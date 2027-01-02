import { useCallback, useRef } from 'react';

import { getConfig } from '@edx/frontend-platform';
import { useIntl } from '@edx/frontend-platform/i18n';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';

import messages from '../../common-components/messages';
import { RECAPTCHA_POLL_INTERVAL_MS, RECAPTCHA_TIMEOUT_MS } from '../../data/constants';

const useRecaptchaSubmission = (actionName = 'submit') => {
  const { formatMessage } = useIntl();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const recaptchaKey = getConfig().RECAPTCHA_SITE_KEY_WEB;

  // The script can finish loading after the user submits, so a pending submission reads the latest value.
  const executeRecaptchaRef = useRef(executeRecaptcha);
  executeRecaptchaRef.current = executeRecaptcha;

  const isReady = !!executeRecaptcha || !recaptchaKey;

  /**
   * Resolves to a token, waiting for Google's script if needed. Resolves to null only when no site key is set.
   * Throws an error with a message for the user if there is no token in time, so callers never submit without one.
   */
  const executeWithFallback = useCallback(async () => {
    if (!recaptchaKey) {
      return null;
    }

    let poll;
    let timer;
    try {
      const token = await Promise.race([
        new Promise((resolve, reject) => {
          const execute = () => {
            if (!executeRecaptchaRef.current) {
              return false;
            }
            clearInterval(poll);
            Promise.resolve(executeRecaptchaRef.current(actionName)).then(resolve, reject);
            return true;
          };
          if (!execute()) {
            poll = setInterval(execute, RECAPTCHA_POLL_INTERVAL_MS);
          }
        }),
        new Promise((resolve) => { timer = setTimeout(() => resolve(null), RECAPTCHA_TIMEOUT_MS); }),
      ]);
      if (token) {
        return token;
      }
    } catch (err) {
      // Handled below: a failure and a missing token show the same message.
    } finally {
      clearInterval(poll);
      clearTimeout(timer);
    }
    throw new Error(formatMessage(messages['recaptcha.verification.failed.message']));
  }, [recaptchaKey, actionName, formatMessage]);

  return {
    executeWithFallback,
    isReady,
    isLoading: recaptchaKey && !executeRecaptcha,
  };
};

export default useRecaptchaSubmission;
