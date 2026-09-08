<script setup>
const props = defineProps({ status: String, size: { default: 'sm' } })

const map = {
  CHO_LAY:          { label: 'Chờ lấy',         class: 'bg-slate-50 text-slate-600 border border-slate-200/60' },
  DANG_LAY:         { label: 'Đang lấy',         class: 'bg-sky-50 text-sky-600 border border-sky-200/50' },
  DA_LAY:           { label: 'Đã lấy',            class: 'bg-indigo-50 text-indigo-600 border border-indigo-200/50' },
  TAI_KHO:          { label: 'Tại kho',           class: 'bg-violet-50 text-violet-600 border border-violet-200/50' },
  DANG_VAN_CHUYEN:  { label: 'Đang vận chuyển',  class: 'bg-amber-50 text-amber-600 border border-amber-200/50' },
  TAI_KHO_PHAT:     { label: 'Kho phát',          class: 'bg-orange-50 text-orange-600 border border-orange-200/50' },
  DANG_PHAT:        { label: 'Đang phát',         class: 'bg-cyan-50 text-cyan-600 border border-cyan-200/50' },
  DA_GIAO:          { label: 'Đã giao',            class: 'bg-emerald-50 text-emerald-600 border border-emerald-200/50' },
  GIAO_THAT_BAI:    { label: 'Thất bại',           class: 'bg-rose-50 text-rose-600 border border-rose-200/50' },
  HOAN_HANG:        { label: 'Hoàn hàng',          class: 'bg-purple-50 text-purple-600 border border-purple-200/50' },
}
const info = map[props.status] || { label: props.status, class: 'bg-zinc-50 text-zinc-600 border border-zinc-200/60' }
</script>

<template>
  <span class="badge-trang-thai" :class="info.class">
    <span
      class="w-1.5 h-1.5 rounded-full bg-current shrink-0"
      :class="{ 'animate-pulse': ['DANG_LAY', 'DANG_VAN_CHUYEN', 'DANG_PHAT'].includes(status) }"
    />
    <span class="truncate font-display tracking-tight text-[11px] font-bold">{{ info.label }}</span>
  </span>
</template>

