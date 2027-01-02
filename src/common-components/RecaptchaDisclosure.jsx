import React from 'react';

import { getConfig } from '@edx/frontend-platform';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';

import messages from './messages';

const RecaptchaDisclosure = () => {
  const { formatMessage } = useIntl();

  if (!getConfig().RECAPTCHA_SITE_KEY_WEB) {
    return null;
  }

  return (
    <div className="mt-2 text-muted micro">
      <FormattedMessage
        id="recaptcha.disclosure.text"
        defaultMessage="This site is protected by reCAPTCHA Enterprise and the Google {privacyPolicy} and {termsOfService} apply."
        description="Notice telling users that Google reCAPTCHA protects the form. privacyPolicy and termsOfService are links to Google's policies."
        values={{
          privacyPolicy: (
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
              {formatMessage(messages['recaptcha.disclosure.privacy.policy'])}
            </a>
          ),
          termsOfService: (
            <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">
              {formatMessage(messages['recaptcha.disclosure.terms.of.service'])}
            </a>
          ),
        }}
      />
    </div>
  );
};

export default RecaptchaDisclosure;
