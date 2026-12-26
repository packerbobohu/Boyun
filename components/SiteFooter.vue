<script setup lang="ts">
const { data: socialLinks } = await useFetch<any[]>('/api/social-links', { default: () => [] })
</script>

<template>
  <footer class="site-footer" aria-label="资源集网站页脚">
    <div class="container footer-inner">
      <section class="footer-brand-panel">
        <div class="footer-brand-lockup">
          <span class="footer-brand-mark" aria-hidden="true"><span></span><span></span><span></span></span>
          <div class="footer-brand-copy">
            <div class="footer-brand-title"><strong>资源集</strong><span>RESOURCE HUB</span></div>
            <p>让好资源更容易被发现</p>
          </div>
        </div>
        <p class="footer-brand-description">专注优质数字资源导航与分享，帮助你更高效地发现、整理和收藏有价值的内容。</p>
      </section>

      <section class="footer-contact-panel" aria-label="联系网站管理员">
        <div class="footer-section-heading">
          <span class="footer-heading-mark" aria-hidden="true"></span>
          <div><strong>联系网站管理员</strong><small>CONNECT WITH US</small></div>
        </div>
        <p class="footer-contact-hint">问题反馈、资源纠错或合作建议，欢迎通过以下平台联系。</p>
        <div v-if="socialLinks?.length" class="footer-social-list">
          <a v-for="(item, index) in socialLinks" :key="`${item.platform}-${index}`" class="footer-social-link" :href="item.url" target="_blank" rel="noopener noreferrer" :aria-label="`通过${item.name}联系网站管理员`" :title="item.name">
            <img v-if="item.icon_url" :src="item.icon_url" :alt="''" class="footer-social-custom-icon">
            <svg v-else-if="item.icon === 'x'" viewBox="0 0 24 24" aria-hidden="true" class="footer-social-svg"><path d="M18.9 2H22l-6.78 7.75L23.2 22h-6.25l-4.9-7.62L5.4 22H2.25l7.25-8.29L1.8 2h6.4l4.43 6.96L18.9 2Zm-1.1 18h1.73L7.27 3.9H5.42L17.8 20Z" fill="currentColor"/></svg>
            <svg v-else-if="item.icon === 'telegram'" viewBox="0 0 24 24" aria-hidden="true" class="footer-social-svg"><path d="M21.7 4.35 18.5 19.4c-.24 1.06-.87 1.32-1.76.82l-4.87-3.59-2.35 2.26c-.26.26-.48.48-.98.48l.35-4.96 9.02-8.15c.39-.35-.08-.55-.6-.2L6.16 13.3l-4.8-1.5c-1.04-.32-1.06-1.04.22-1.55L20.35 3.1c.86-.32 1.62.2 1.35 1.25Z" fill="currentColor"/></svg>
            <span v-else class="footer-social-monogram">{{ (item.name || item.platform || '?').slice(0, 1).toUpperCase() }}</span>
            <span class="footer-social-name">{{ item.name }}</span>
            <span class="footer-social-arrow" aria-hidden="true">↗</span>
          </a>
        </div>
        <p v-else class="footer-social-empty">管理员暂未配置联系平台</p>
      </section>

      <section class="footer-links-panel">
        <strong class="footer-quick-title">网站信息</strong>
        <NuxtLink to="/disclaimer" class="footer-quick-link">免责声明 <span aria-hidden="true">↗</span></NuxtLink>
        <span class="footer-copyright">© {{ new Date().getFullYear() }} 资源集 · RESOURCE HUB</span>
        <span class="footer-legal">尊重资源版权及原作者权益</span>
      </section>
    </div>
    <div class="container footer-bottom-line"><span>DISCOVER · ORGANIZE · SHARE</span><span>让优质资源触手可及</span></div>
    <span class="footer-glow footer-glow-one" aria-hidden="true"></span>
    <span class="footer-glow footer-glow-two" aria-hidden="true"></span>
  </footer>
</template>
