window.webAnalyticsBeforeSend = (event) => {
  // The analytics script attaches the external referrer after this hook runs.
  const referrer = document.referrer && new URL(document.referrer);
  if (referrer && referrer.origin !== location.origin && referrer.href !== referrer.origin + '/') {
    return null;
  }

  const page = new URL(event.url);
  page.search = '';
  page.hash = '';
  return { ...event, url: page.href };
};
