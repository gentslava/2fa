import { useEscapeLayer, useReturnFocus } from '@/hooks/useLayer';
import { Sparkles, ArrowRight, X } from 'lucide-react';
import { createT, type Language } from '@/utils/i18n';
import { WHATS_NEW } from '@/utils/update-notes';
import { whatsNewUrl } from '@/utils/links';

interface UpdateModalProps {
  version: string;
  language: Language;
  onClose: () => void;
}

export function UpdateModal({ version, language, onClose }: UpdateModalProps) {
  const t = createT(language);
  const highlights = WHATS_NEW[version] || [];
  const openInTab = (url: string) => {
    chrome.tabs.create({ url });
  };

  // Escape closes it, as it does every other dialog here. It counts as an
  // explicit dismissal for the same reason the corner button does: nothing
  // reaches this handler without the user asking for it.
  useEscapeLayer(onClose);
  useReturnFocus();

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 anim-backdrop">
      {/* The changelog can run long, so it scrolls while the rating block and
          the dismiss button stay pinned — the rating is the whole reason this
          modal earns its interruption, and it must never be scrolled past. */}
      <div className="bg-white dark:bg-dark-800 rounded-lg border border-gray-200 dark:border-dark-600 max-w-sm w-full max-h-[92vh] shadow-xl flex flex-col overflow-hidden anim-pop">
        <div className="px-5 pt-5 pb-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="text-accent-500" size={20} />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{t('update.title')}</h2>
            <span className="ms-auto text-xs font-medium text-gray-500 dark:text-gray-400">v{version}</span>
            <button
              onClick={onClose}
              aria-label={t('update.gotIt')}
              className="-me-1.5 flex-shrink-0 rounded p-1 text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 min-h-0">
          <ul className="space-y-2 pb-3">
            {highlights.map((key) => (
              <li key={key} className="flex items-start gap-2 text-xs leading-relaxed text-gray-700 dark:text-gray-300">
                <span className="text-accent-600 dark:text-accent-400 mt-0.5">&bull;</span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>

          {/* One line per change is all this modal has room for, and the
              change people will have a question about — something that types
              into their pages — deserves more than a line. The full answer,
              with the safety model spelled out, is on the site. */}
          <button
            type="button"
            onClick={() => openInTab(whatsNewUrl(language, version))}
            className="mb-2 flex items-center gap-1.5 text-xs font-medium text-accent-600 dark:text-accent-400 hover:underline"
          >
            <ArrowRight size={13} className="rtl:rotate-180" />
            {t('update.learnMore')}
          </button>
        </div>

        <div className="flex-shrink-0 px-5 pb-5 pt-3 border-t border-gray-100 dark:border-dark-700">
          <button
            onClick={onClose}
            className="w-full font-medium text-sm py-2.5 rounded-lg transition-colors bg-accent-600 hover:bg-accent-700 text-white"
          >
            {t('update.gotIt')}
          </button>
        </div>
      </div>
    </div>
  );
}
