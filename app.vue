<template>
  <NuxtErrorBoundary>
    <NuxtPage />
    <template #error="{ error, clearError }">
      <main class="container page" role="alert">
        <div class="empty-state">
          <span class="empty-icon">!</span>
          <strong>页面暂时无法正常显示</strong>
          <p>页面运行时发生异常。你可以重新加载当前页面，或返回首页继续浏览。</p>
          <p v-if="error?.message" class="error-detail">{{ error.message }}</p>
          <div class="row" style="justify-content:center;margin-top:18px">
            <button class="btn" type="button" @click="clearError">重新尝试</button>
            <NuxtLink to="/" class="btn btn-secondary">返回首页</NuxtLink>
          </div>
        </div>
      </main>
    </template>
  </NuxtErrorBoundary>
</template>

<style>
.error-detail {
  max-width: 760px;
  margin: 12px auto 0 !important;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fff2f0;
  color: #a33c36 !important;
  overflow-wrap: anywhere;
  text-align: left;
}
</style>
