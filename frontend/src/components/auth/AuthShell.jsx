import { AuthLogo } from './AuthLogo.jsx';
import { AuthMarketingPanel } from './AuthMarketingPanel.jsx';

/**
 * Split auth layout: marketing left (desktop), form right. Mobile shows compact logo + form.
 */
export function AuthShell({ children }) {
  return (
    <div className="min-h-screen bg-[#06080c]">
      <div className="border-b border-slate-800/90 bg-[#06080c] px-5 py-4 lg:hidden">
        <AuthLogo />
      </div>

      <div className="grid min-h-[calc(100vh-57px)] lg:min-h-screen lg:grid-cols-2">
        <AuthMarketingPanel className="hidden lg:flex" />
        <div className="flex flex-col justify-center px-5 py-10 sm:px-8 lg:px-12 xl:px-16 lg:py-12">
          <div className="mx-auto w-full max-w-[420px]">{children}</div>
        </div>
      </div>
    </div>
  );
}
