/* Relay MainBareng: meneruskan pesan antara laptop (host) dan HP (phone) lewat WebSocket.
   Satu "Room" (Durable Object) per kode ruang. Tidak menyimpan data apa pun. */

const MAX_BYTES = 65536;

export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  host() { return this.ctx.getWebSockets('host')[0]; }

  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Butuh WebSocket', { status: 426 });
    const url = new URL(req.url);
    const role = url.searchParams.get('role');
    const pid = (url.searchParams.get('pid') || '').slice(0, 40);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    if (role === 'host') {
      for (const w of this.ctx.getWebSockets('host')) { try { w.close(4000, 'diganti'); } catch (e) {} }
      this.ctx.acceptWebSocket(server, ['host']);
      server.send(JSON.stringify({ t: 'ready' }));
    } else if (role === 'phone' && pid) {
      if (!this.host()) {
        server.accept();
        server.send(JSON.stringify({ t: 'nohost' }));
        server.close(4004, 'ruang tidak ada');
        return new Response(null, { status: 101, webSocket: client });
      }
      for (const w of this.ctx.getWebSockets('p:' + pid)) { try { w.close(4001, 'diganti'); } catch (e) {} }
      this.ctx.acceptWebSocket(server, ['phone', 'p:' + pid]);
      this.host().send(JSON.stringify({ joined: pid }));
    } else {
      return new Response('role atau pid salah', { status: 400 });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > MAX_BYTES) return;
    const tags = this.ctx.getTags(ws);
    if (tags.includes('host')) {
      let o;
      try { o = JSON.parse(msg); } catch (e) { return; }
      if (!o || typeof o.to !== 'string') return;           // ping keep-alive dari laptop diabaikan
      const out = JSON.stringify(o.m);
      for (const w of this.ctx.getWebSockets('p:' + o.to)) { try { w.send(out); } catch (e) {} }
    } else {
      const tag = tags.find(t => t.startsWith('p:'));
      const h = this.host();
      if (tag && h) h.send('{"from":' + JSON.stringify(tag.slice(2)) + ',"m":' + msg + '}');
    }
  }

  webSocketClose(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'selesai'); } catch (e) {}
    const tags = this.ctx.getTags(ws);
    if (code === 4000 || code === 4001) return;             // hanya diganti sambungan baru
    if (tags.includes('host')) {
      for (const w of this.ctx.getWebSockets('phone')) { try { w.send('{"t":"hostleft"}'); } catch (e) {} }
    } else {
      const tag = tags.find(t => t.startsWith('p:'));
      const h = this.host();
      if (tag && h) h.send(JSON.stringify({ left: tag.slice(2) }));
    }
  }

  webSocketError(ws) { try { ws.close(1011, 'error'); } catch (e) {} }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/') return new Response('MainBareng relay aktif');
    if (url.pathname !== '/ws') return new Response('tidak ditemukan', { status: 404 });
    /* hanya situs Anda yang boleh memakai relay ini */
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (allowed.length && !allowed.includes(req.headers.get('Origin') || '')) return new Response('dilarang', { status: 403 });
    const room = (url.searchParams.get('room') || '').toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(room)) return new Response('kode ruang salah', { status: 400 });
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
  }
};
