import type { PlaceCandidate } from '../src/types.ts';

interface WeatherAndCityResult {
  temp: number | null;
  weather_code: number | null;
  is_day: number;
  timezone?: string;
  city?: string;
}

// 调用 Open-Meteo（全球免费直连）与 BigDataCloud（免 Key 中文反向地理编码），带 4 秒超时兜底
export async function fetchWeatherAndCity(
  lat: number,
  lng: number
): Promise<WeatherAndCityResult> {
  const result: WeatherAndCityResult = {
    temp: null,
    weather_code: null,
    is_day: 1,
  };

  try {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
      lat
    )}&longitude=${encodeURIComponent(
      lng
    )}&current=temperature_2m,weather_code,is_day&timezone=auto`;
    const wRes = await fetch(weatherUrl, { signal: AbortSignal.timeout(4000) });
    if (wRes.ok) {
      const wData = (await wRes.json()) as {
        timezone?: string;
        current?: {
          temperature_2m?: number;
          weather_code?: number;
          is_day?: number;
        };
      };
      if (wData.timezone) result.timezone = wData.timezone;
      if (wData.current) {
        if (typeof wData.current.temperature_2m === 'number') {
          result.temp = wData.current.temperature_2m;
        }
        if (typeof wData.current.weather_code === 'number') {
          result.weather_code = wData.current.weather_code;
        }
        if (typeof wData.current.is_day === 'number') {
          result.is_day = wData.current.is_day;
        }
      }
    }
  } catch {
    // 外部天气超时不阻断主流程
  }

  try {
    const geoUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      lat
    )}&longitude=${encodeURIComponent(lng)}&localityLanguage=zh`;
    const gRes = await fetch(geoUrl, { signal: AbortSignal.timeout(4000) });
    if (gRes.ok) {
      const gData = (await gRes.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
      };
      const city = gData.city || gData.locality || gData.principalSubdivision;
      if (city) {
        result.city = city.replace(/市$/, '');
      }
    }
  } catch {
    // 反向地理编码失败时沿用已有城市名
  }

  return result;
}

// 判断坐标是否大致位于中国大陆范围，用于优先切换高德搜索
function isLikelyInChina(lat?: number, lng?: number): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  return lat >= 18 && lat <= 54 && lng >= 73 && lng <= 135;
}

// 跨境双引擎地点搜索：配置 AMAP_KEY 且在国内坐标时走高德 POI，否则走 Photon OSM
export async function searchPlaces(
  query: string,
  lat?: number,
  lng?: number
): Promise<PlaceCandidate[]> {
  const q = query.trim();
  if (!q) return [];

  const amapKey = process.env.AMAP_KEY;
  if (amapKey && (isLikelyInChina(lat, lng) || (lat === undefined && /[\u4e00-\u9fa5]/.test(q)))) {
    try {
      const amapUrl = `https://restapi.amap.com/v3/place/text?key=${encodeURIComponent(
        amapKey
      )}&keywords=${encodeURIComponent(q)}&offset=6&page=1&extensions=base`;
      const res = await fetch(amapUrl, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const data = (await res.json()) as {
          status?: string;
          pois?: Array<{
            name?: string;
            address?: string | string[];
            cityname?: string;
            adname?: string;
            location?: string;
          }>;
        };
        if (data.status === '1' && Array.isArray(data.pois)) {
          return data.pois
            .map((poi) => {
              const [pLng, pLat] = (poi.location || '').split(',').map(Number);
              if (!poi.name || Number.isNaN(pLat) || Number.isNaN(pLng)) return null;
              const addrText =
                typeof poi.address === 'string' && poi.address.length > 0
                  ? `${poi.cityname || ''}${poi.adname || ''} · ${poi.address}`
                  : `${poi.cityname || ''}${poi.adname || ''}`;
              return {
                name: poi.name,
                address: addrText || '中国',
                lat: pLat,
                lng: pLng,
              };
            })
            .filter((item): item is PlaceCandidate => item !== null);
        }
      }
    } catch {
      // 高德失败则回退到 Photon
    }
  }

  try {
    let photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6`;
    if (typeof lat === 'number' && typeof lng === 'number' && !Number.isNaN(lat) && !Number.isNaN(lng)) {
      photonUrl += `&lat=${lat}&lon=${lng}`;
    }
    const res = await fetch(photonUrl, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          name?: string;
          street?: string;
          city?: string;
          district?: string;
          country?: string;
        };
      }>;
    };
    if (!Array.isArray(data.features)) return [];

    return data.features
      .map((f) => {
        const coords = f.geometry?.coordinates;
        const props = f.properties;
        if (!coords || coords.length < 2) return null;
        const name = props?.name || props?.street || props?.city;
        if (!name) return null;
        const addressParts = [props?.city, props?.district, props?.street, props?.country].filter(
          (v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx && v !== name
        );
        return {
          name,
          address: addressParts.join(' · ') || '已定位地点',
          lat: coords[1],
          lng: coords[0],
        };
      })
      .filter((item): item is PlaceCandidate => item !== null);
  } catch {
    return [];
  }
}
