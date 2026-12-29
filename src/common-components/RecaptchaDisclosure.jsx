import React from 'react';

import { getConfig } from '@edx/frontend-platform';

const RecaptchaDisclosure = () => {
  if (!getConfig().RECAPTCHA_SITE_KEY_WEB) {
    return null;
  }

  return (
    <div className="mt-2 text-muted micro">
      This site is protected by reCAPTCHA Enterprise and the Google
      <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer"> Privacy Policy</a> and
      <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer"> Terms of Service</a> apply.
    </div>
  );
};

export default RecaptchaDisclosure;
