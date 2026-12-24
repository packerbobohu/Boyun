<script setup lang="ts">
const props = defineProps<{ resource: any }>()
const copied = ref(false)

const firstLink = computed(() =>
  Array.isArray(props.resource?.links)
    ? props.resource.links.find((item: any) => item?.url)
    : null
)

const dateText = computed(() => {
  const value = props.resource?.created_at
  return value ? String(value).slice(0, 10) : ''
})

// 详情页统一使用数据库主键，避免把“百度网盘”等中文平台名称
// 或不规范的历史 slug 当作资源标识传入详情 API。
const detailPath = computed(() => {
  const id = props.resource?.id
  return id !== undefined && id !== null && String(id).length
    ? `/resource/id-${encodeURIComponent(String(id))}`
    : '/library'
})

async function copyLink() {
  if (!firstLink.value?.url || !import.meta.client) return
  try {
    await navigator.clipboard.writeText(String(firstLink.value.url))
    copied.value = true
    window.setTimeout(() => { copied.value = false }, 1800)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <article class="resource-card resource-text-card">
    <div class="resource-card-body">
      <div class="resource-card-meta">
        <span class="category-label">{{ resource.category_name || '精选资源' }}</span>
        <div class="resource-meta-right">
          <time v-if="dateText">{{ dateText }}</time>
          <span v-if="resource.is_featured" class="resource-featured-label">精选资源</span>
        </div>
      </div>

      <h3 class="resource-text-title">{{ resource.title }}</h3>
      <p class="resource-text-summary">
        {{ resource.summary || '暂无简介，查看详情了解资源内容。' }}
      </p>

      <div class="resource-card-bottom resource-text-actions">
        <a
          v-if="firstLink"
          class="resource-action-primary"
          :href="firstLink.url"
          target="_blank"
          rel="noopener noreferrer"
          @click.stop
        >打开{{ firstLink.platform || '分享链接' }} ↗</a>

        <button
          v-if="firstLink"
          type="button"
          class="resource-action-button"
          @click.stop="copyLink"
        >{{ copied ? '已复制' : '复制链接' }}</button>

        <NuxtLink
          class="resource-action-button"
          :to="detailPath"
          @click.stop
        >查看详情</NuxtLink>
      </div>
    </div>
  </article>
</template>
