<script setup lang="ts">
const props = defineProps<{ resource: any }>()
const copied = ref(false)
const isFavorited = ref(Boolean(props.resource?.is_favorited))
const favoriteLoading = ref(false)
const favoriteError = ref('')
const route = useRoute()

// 跨首页、资源库和收藏页共享收藏状态，避免组件卸载/重新挂载后状态回退。
const favoriteState = useState<Record<string, boolean>>('resource-favorite-state', () => ({}))
const resourceKey = computed(() => String(props.resource?.id ?? ''))

watch(() => props.resource?.is_favorited, serverValue => {
  // 新列表数据以服务端收藏关系为准；同一页面内点击后的变化由共享状态维护。
  if (resourceKey.value && typeof serverValue !== 'undefined') {
    isFavorited.value = Boolean(serverValue)
    favoriteState.value[resourceKey.value] = Boolean(serverValue)
  } else if (resourceKey.value && typeof favoriteState.value[resourceKey.value] === 'boolean') {
    isFavorited.value = favoriteState.value[resourceKey.value]
  }
}, { immediate: true })

async function toggleFavorite() {
  const resourceId = props.resource?.id
  if (!resourceId || favoriteLoading.value) return

  favoriteLoading.value = true
  favoriteError.value = ''
  try {
    if (isFavorited.value) {
      await $fetch(`/api/favorites/${encodeURIComponent(String(resourceId))}`, {
        method: 'DELETE',
        credentials: 'same-origin'
      })
      isFavorited.value = false
      favoriteState.value[resourceKey.value] = false
    } else {
      await $fetch('/api/favorites', {
        method: 'POST',
        body: { resourceId: String(resourceId) },
        credentials: 'same-origin'
      })
      isFavorited.value = true
      favoriteState.value[resourceKey.value] = true
    }
  } catch (error: any) {
    const status = Number(error?.statusCode || error?.status || error?.response?.status)
    if (status === 401) {
      await navigateTo({ path: '/login', query: { redirect: route.fullPath } })
      return
    }
    favoriteError.value = error?.data?.statusMessage || (isFavorited.value ? '取消收藏失败，请重试' : '收藏失败，请重试')
  } finally {
    favoriteLoading.value = false
  }
}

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
        <button
          type="button"
          class="resource-action-button favorite-toggle"
          :class="{ 'is-favorited': isFavorited }"
          :disabled="favoriteLoading || !resource?.id"
          :aria-pressed="isFavorited"
          :aria-label="isFavorited ? '取消收藏' : '收藏资源'"
          :title="isFavorited ? '点击取消收藏' : '点击收藏到我的收藏'"
          @click.stop="toggleFavorite"
        >{{ favoriteLoading ? '处理中…' : (isFavorited ? '♥ 已收藏' : '♡ 收藏') }}</button>

        <button
          v-if="firstLink"
          type="button"
          class="resource-action-button"
          @click.stop="copyLink"
        >{{ copied ? '已复制' : '复制链接' }}</button>

        <a
          v-if="firstLink"
          class="resource-action-primary"
          :href="firstLink.url"
          target="_blank"
          rel="noopener noreferrer"
          @click.stop
        >打开{{ firstLink.platform || '分享链接' }} ↗</a>

        <NuxtLink
          class="resource-action-button"
          :to="detailPath"
          @click.stop
        >详情</NuxtLink>
      </div>
      <p v-if="favoriteError" class="resource-favorite-error" role="alert">{{ favoriteError }}</p>
    </div>
  </article>
</template>
