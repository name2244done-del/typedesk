(function () {
  'use strict';

  async function setupAdminLink() {
    const config = window.TYPEDESK_SUPABASE_CONFIG;

    if (
      !config ||
      !config.url ||
      !config.publishableKey ||
      !window.supabase
    ) {
      return;
    }

    try {
      const db = window.supabase.createClient(
        config.url,
        config.publishableKey
      );

      const { data, error } = await db.auth.getSession();

      if (error || !data.session) return;

      const { data: result, error: verifyError } =
        await db.functions.invoke('typedes-admin-api', {
          body: { action: 'verify' }
        });

      if (
        verifyError ||
        !result ||
        result.authorized !== true
      ) {
        return;
      }

      const desktopNav = document.querySelector('.side-nav');
      const mobileNav = document.querySelector('.mobile-nav');

      if (desktopNav && !document.getElementById('adminNavLink')) {
        const link = document.createElement('a');
        link.id = 'adminNavLink';
        link.className = 'nav-item';
        link.href = 'admin.html';

        const icon = document.createElement('span');
        icon.textContent = '⚙';

        link.append(icon, document.createTextNode(' Admin Control Centre'));
        desktopNav.appendChild(link);
      }

      if (mobileNav && !document.getElementById('mobileAdminNavLink')) {
        const link = document.createElement('a');
        link.id = 'mobileAdminNavLink';
        link.className = 'mobile-nav-item';
        link.href = 'admin.html';

        const icon = document.createElement('span');
        icon.textContent = '⚙';

        link.append(icon, document.createTextNode('Admin'));
        mobileNav.appendChild(link);
      }

    } catch (error) {
      console.error('Admin navigation check failed:', error);
    }
  }

  setupAdminLink();
})();
