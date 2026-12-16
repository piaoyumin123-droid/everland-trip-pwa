import { Heart, Sparkles } from 'lucide-react';
import type { MemberId, MemberProfile } from '../types';

interface IdentityGateProps {
  members: MemberProfile[];
  onSelect: (id: MemberId) => void;
}

export function IdentityGate({ members, onSelect }: IdentityGateProps) {
  return (
    <div className="min-h-screen notebook-paper flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-[390px] polaroid-card rounded-3xl p-7 relative">
        <div className="washi-tape w-24 h-4 rounded-xs absolute -top-2 left-1/2 -translate-x-1/2 -rotate-2" />

        <div className="text-center mt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2EBEB] text-[#9E6367] text-[11px] font-medium tracking-wide mb-3">
            <Sparkles className="w-3 h-3" />
            <span>双人专属手账空间</span>
          </div>
          <h1 className="font-editorial text-2xl font-bold text-[#18191B]">欢迎来到爱宝乐园</h1>
          <p className="text-xs text-[#5E626B] mt-1.5">请选择你的身份进入今天的乐园</p>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-7">
          {members.map((member, index) => (
            <button
              key={member.id}
              type="button"
              onClick={() => onSelect(member.id)}
              className="group polaroid-card rounded-2xl p-4 pb-5 text-center transition-all hover:-translate-y-0.5 hover:border-[#9E6367]/50 active:scale-95 cursor-pointer"
            >
              <div
                className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center font-editorial text-xl font-bold mb-3 border ${
                  index === 0
                    ? 'bg-[#F2EBEB] text-[#9E6367] border-[#E2D6D7]'
                    : 'bg-[#EAEFED] text-[#4F5D57] border-[#D5DFDA]'
                }`}
              >
                {member.name.slice(0, 1)}
              </div>
              <div className="font-semibold text-[#18191B] text-sm">{member.name}</div>
              <div className="text-[11px] text-[#5E626B] mt-0.5">{member.city}</div>
              <div className="mt-3 inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-[#F2F3F5] border border-[#E2E3E8] text-[#5E626B] group-hover:border-[#9E6367]/60 group-hover:text-[#9E6367]">
                <Heart className="w-3 h-3 fill-current" />
                <span>我是{member.name}</span>
              </div>
            </button>
          ))}
        </div>

        <p className="text-[11px] text-center text-[#8E939E] mt-6">
          进入后可随时点击右上角切换身份或修改昵称
        </p>
      </div>
    </div>
  );
}
