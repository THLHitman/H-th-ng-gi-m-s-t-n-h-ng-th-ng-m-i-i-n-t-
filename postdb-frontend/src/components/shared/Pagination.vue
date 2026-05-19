<script setup>
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
const props = defineProps({ page: Number, totalPages: Number, total: Number })
const emit  = defineEmits(['change'])
</script>

<template>
  <div class="flex items-center justify-between px-4 py-3 border-t border-surface-100">
    <span class="text-sm text-slate-500">Tổng <b class="text-slate-700">{{ total }}</b> bản ghi</span>
    <div class="flex items-center gap-1">
      <button class="btn-secondary !px-2.5 !py-1.5" :disabled="page <= 1" @click="emit('change', page - 1)">
        <ChevronLeft :size="16" />
      </button>
      <span class="px-3 py-1.5 text-sm text-slate-700 font-medium">{{ page }} / {{ totalPages }}</span>
      <button class="btn-secondary !px-2.5 !py-1.5" :disabled="page >= totalPages" @click="emit('change', page + 1)">
        <ChevronRight :size="16" />
      </button>
    </div>
  </div>
</template>
