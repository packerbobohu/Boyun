<template>
  <footer class="site-footer" aria-label="资源集网站页脚">
    <div class="container footer-inner">
      <div class="footer-brand-lockup">
        <span class="footer-brand-mark" aria-hidden="true">
          <span></span><span></span><span></span>
        </span>
        <div class="footer-brand-copy">
          <div class="footer-brand-title">
            <strong>资源集</strong>
            <span>RESOURCE HUB</span>
          </div>
          <p>让好资源更容易被发现</p>
        </div>
      </div>

      <div class="footer-theme" aria-label="网站定位">
        <span class="footer-theme-item"><i aria-hidden="true">⌕</i> 优质资源导航</span>
        <span class="footer-theme-divider" aria-hidden="true"></span>
        <span class="footer-theme-item"><i aria-hidden="true">↗</i> 网盘资源分享</span>
        <span class="footer-theme-divider" aria-hidden="true"></span>
        <span class="footer-theme-item"><i aria-hidden="true">✦</i> 高效发现与收藏</span>
      </div>

      <div class="footer-meta">
        <span class="footer-copyright">© {{ new Date().getFullYear() }} 资源集</span>
        <span class="footer-legal">尊重资源版权及原作者权益</span>
        <NuxtLink to="/disclaimer" class="footer-disclaimer-link">免责声明 <span aria-hidden="true">↗</span></NuxtLink>
      </div>
    </div>
    <span class="footer-glow footer-glow-one" aria-hidden="true"></span>
    <span class="footer-glow footer-glow-two" aria-hidden="true"></span>
  </footer>
</template>
