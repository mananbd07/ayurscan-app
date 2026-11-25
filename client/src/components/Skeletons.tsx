import React from 'react';

export const HomeBentoSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-pulse">
    {[0, 1, 2].map((idx) => (
      <div
        key={idx}
        className="bg-white rounded-[28px] p-4 border border-[#E6DFD3] space-y-3 shadow-[0_8px_30px_rgb(31,45,38,0.03)]"
      >
        <div className="flex items-center justify-between">
          <div className="h-3 w-20 rounded-full bg-[#EFE7D8]" />
          <div className="h-6 w-10 rounded-full bg-[#F6F1E9]" />
        </div>
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-[#EFE7D8] shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-6 w-20 rounded-lg bg-[#EFE7D8]" />
            <div className="h-3 w-24 rounded-full bg-[#F6F1E9]" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#E6DFD3]/60">
          <div className="h-6 rounded-lg bg-[#F6F1E9]" />
          <div className="h-6 rounded-lg bg-[#F6F1E9]" />
          <div className="h-6 rounded-lg bg-[#F6F1E9]" />
        </div>
      </div>
    ))}
  </div>
);

export const FoodsGridSkeleton: React.FC<{ compactCols?: boolean }> = ({ compactCols = false }) => (
  <div
    className={`grid gap-3.5 animate-pulse ${
      compactCols ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
    }`}
  >
    {[0, 1, 2, 3, 4, 5].map((idx) => (
      <div
        key={idx}
        className="bg-white rounded-[24px] p-4 border border-[#E6DFD3] space-y-3 shadow-[0_8px_24px_rgb(31,45,38,0.03)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-3/4 rounded-full bg-[#EFE7D8]" />
            <div className="h-3 w-1/2 rounded-full bg-[#F6F1E9]" />
            <div className="h-3.5 w-16 rounded-full bg-[#F7E8D9]" />
          </div>
          <div className="h-8 w-16 rounded-full bg-[#F6F1E9]" />
        </div>
        <div className="pt-2 border-t border-[#E6DFD3]/60 space-y-2">
          <div className="flex justify-between gap-2">
            <div className="h-5 w-20 rounded-full bg-[#EFE7D8]" />
            <div className="h-5 w-28 rounded-full bg-[#F6F1E9]" />
          </div>
          <div className="h-8 w-full rounded-xl bg-[#F6F1E9]" />
        </div>
      </div>
    ))}
  </div>
);

export const HistoryPageSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {[0, 1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="bg-white rounded-[24px] p-4 border border-[#E6DFD3] space-y-3 shadow-[0_6px_22px_rgb(31,45,38,0.03)]"
        >
          <div className="flex items-start gap-3">
            <div className="w-16 h-16 rounded-2xl bg-[#EFE7D8] shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-36 rounded-full bg-[#F6F1E9]" />
              <div className="h-5 w-24 rounded-lg bg-[#EFE7D8]" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-6 w-24 rounded-full bg-[#F6F1E9]" />
            <div className="h-6 w-20 rounded-full bg-[#F6F1E9]" />
          </div>
          <div className="pt-2 border-t border-[#E6DFD3]/60 flex justify-between">
            <div className="h-5 w-44 rounded-full bg-[#F6F1E9]" />
            <div className="h-5 w-16 rounded-full bg-[#EFE7D8]" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const ProfileCardsSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse">
    <div className="lg:col-span-5 space-y-5">
      <div className="bg-white rounded-[28px] p-5 border border-[#E6DFD3] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-[#EFE7D8]" />
          <div className="space-y-2 flex-1">
            <div className="h-4 w-32 rounded-full bg-[#EFE7D8]" />
            <div className="h-3 w-24 rounded-full bg-[#F6F1E9]" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#E6DFD3]/70">
          <div className="h-14 rounded-2xl bg-[#F6F1E9]" />
          <div className="h-14 rounded-2xl bg-[#F6F1E9]" />
        </div>
      </div>

      <div className="bg-white rounded-[28px] p-5 border border-[#E6DFD3] space-y-3">
        <div className="h-4 w-40 rounded-full bg-[#EFE7D8]" />
        <div className="h-3 w-full rounded-full bg-[#F6F1E9]" />
        <div className="h-3 w-full rounded-full bg-[#F6F1E9]" />
        <div className="h-3 w-full rounded-full bg-[#F6F1E9]" />
      </div>
    </div>

    <div className="lg:col-span-7 space-y-5">
      <div className="h-44 rounded-[28px] bg-[#EFE7D8]/70 border border-[#E6DFD3]" />
      <div className="h-48 rounded-[28px] bg-white border border-[#E6DFD3]" />
    </div>
  </div>
);
