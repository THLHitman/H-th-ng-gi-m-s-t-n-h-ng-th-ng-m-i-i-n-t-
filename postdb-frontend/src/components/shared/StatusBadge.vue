<script setup>
const props = defineProps({ status: String, size: { default: 'sm' } })

const map = {
  CHO_LAY:          { label: 'Chờ lấy',         class: 'bg-slate-100 text-slate-600' },
  DANG_LAY:         { label: 'Đang lấy',         class: 'bg-blue-100 text-blue-700' },
  DA_LAY:           { label: 'Đã lấy',            class: 'bg-indigo-100 text-indigo-700' },
  TAI_KHO:          { label: 'Tại kho',           class: 'bg-purple-100 text-purple-700' },
  DANG_VAN_CHUYEN:  { label: 'Đang vận chuyển',  class: 'bg-yellow-100 text-yellow-700' },
  TAI_KHO_PHAT:     { label: 'Kho phát',          class: 'bg-orange-100 text-orange-700' },
  DANG_PHAT:        { label: 'Đang phát',         class: 'bg-cyan-100 text-cyan-700' },
  DA_GIAO:          { label: 'Đã giao',            class: 'bg-emerald-100 text-emerald-700' },
  GIAO_THAT_BAI:    { label: 'Thất bại',           class: 'bg-red-100 text-red-600' },
  HOAN_HANG:        { label: 'Hoàn hàng',          class: 'bg-rose-100 text-rose-700' },
}
const info = map[props.status] || { label: props.status, class: 'bg-gray-100 text-gray-600' }
</script>

<template>
  <span class="badge-trang-thai" :class="info.class">
    <span class="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
    {{ info.label }}
  </span>
</template>
