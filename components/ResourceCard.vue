<script setup lang="ts">
const props = defineProps<{ resource: any }>()
const copied = ref(false)
const firstLink = computed(() => Array.isArray(props.resource?.links) ? props.resource.links.find((item: any) => item?.url) : null)
const dateText = computed(() => {
  const value = props.resource?.created_at
  if (!value) return ''
  return String(value).slice(0, 10)
})
async function copyLink() {
  if (!firstLink.value?.url) return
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
      <p class="resource-text-summary">{{ resource.summary || '暂无简介，查看详情了解资源内容。' }}</p>
      <div class="resource-card-bottom resource-text-actions">
        <a
          v-if="firstLink"
          class="resource-action-primary"
          :href="firstLink.url"
          target="_blank"
          rel="noopener noreferrer"
          @click.stop
        >打开{{ firstLink.platform || '分享链接' }} ↗</a>
        <button v-if="firstLink" type="button" class="resource-action-button" @click.stop="copyLink">
          {{ copied ? '已复制' : '复制链接' }}
        </button>
        <NuxtLink class="resource-action-button" :to="`/resource/${resource.slug}`">查看详情</NuxtLink>
      </div>
    </div>
  </article>
</template>
