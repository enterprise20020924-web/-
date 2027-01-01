import { resolveDeviceMode } from '../../../device-mode';

// A fixed launcher follows the host viewport, not the scrollable conversation.
export function launcherViewport(host: Window) {
  const root = host.document.documentElement;
  const width = root.clientWidth || host.innerWidth;
  const height = root.clientHeight || host.innerHeight;
  const pocket = resolveDeviceMode(host) === 'phone';
  return {
    width, height, pocket,
    size: pocket ? 68 : width <= 480 ? 120 : 256,
  };
}
