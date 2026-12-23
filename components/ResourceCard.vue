<script setup lang="ts">
defineProps<{ resource: any }>()
</script>
<template>
  <NuxtLink :to="`/resource/${resource.slug}`" class="resource-card">
    <div class="resource-cover-wrap">
      <img v-if="resource.cover_url" class="resource-cover" :src="resource.cover_url" :alt="resource.title" loading="lazy">
      <div v-else class="resource-cover resource-cover-placeholder"><span class="cover-orbit orbit-one"></span><span class="cover-orbit orbit-two"></span><span class="cover-glyph">R</span></div>
      <span v-if="resource.is_featured" class="featured-flag">精选推荐</span>
    </div>
    <div class="resource-card-body">
      <div class="resource-card-meta"><span class="category-label">{{ resource.category_name || '精选资源' }}</span><span v-if="resource.view_count != null">{{ Number(resource.view_count).toLocaleString() }} 次浏览</span></div>
      <h3>{{ resource.title }}</h3>
      <p>{{ resource.summary || '查看资源详情，获取更多介绍与分享信息。' }}</p>
      <div class="resource-card-bottom"><span>查看详情</span><span class="arrow-circle">↗</span></div>
    </div>
  </NuxtLink>
</template>
