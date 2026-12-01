import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec = promisify(execFile);

// Node 20/22 fetch does not automatically honor HTTP(S)_PROXY. Use the
// system curl in proxy-managed environments; never print proxy values.
export async function publicRead(raw, method = 'GET') {
  const url = new URL(raw);
  if (url.origin !== 'https://viewsocial.net' || url.username || url.password || !['GET', 'HEAD'].includes(method)) throw Error('Only public ViewSocial reads are allowed');
  if (process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy) {
    const args = ['--silent', '--show-error', '--retry', '2', '--retry-all-errors', '--retry-delay', '1', '--max-time', '30', '--connect-timeout', '10', '--write-out', '\n%{http_code}'];
    if (method === 'HEAD') args.push('--head');
    args.push('--url', url.href);
    const {stdout} = await exec('curl', args, {maxBuffer: 8 * 1024 * 1024, timeout: 35000});
    const boundary = stdout.lastIndexOf('\n'), status = Number(stdout.slice(boundary + 1));
    return {status, ok: status >= 200 && status < 300, json: async () => JSON.parse(stdout.slice(0, boundary))};
  }
  return fetch(url, {method, signal: AbortSignal.timeout(30000), redirect: 'error'});
}
