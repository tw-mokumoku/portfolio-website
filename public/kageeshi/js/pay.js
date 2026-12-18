// Payment layer. The game only talks to Pay.provider via purchase(product) -> Promise<{ok, txId, error?}>.
// v1 ships MockProvider (no real charge). Later: StripeProvider / GooglePlayProvider implementing
// the same method, with server-side receipt verification before granting paid currency.

const MockProvider = {
  name: 'demo',
  purchase(product) {
    return new Promise((resolve) => {
      UI.modal(`
        <h3>デモ決済</h3>
        <p class="demo-note">これはデモです。実際には請求されません。</p>
        <p><b>${U.esc(product.label)}</b><br>価格: ¥${U.fmt(product.yen)}（税込）</p>
        <div class="row"><button class="btn primary" data-ok>購入する（デモ）</button><button class="btn" data-cancel>やめる</button></div>`,
        (root, close) => {
          root.querySelector('[data-ok]').onclick = () => { close(); resolve({ ok: true, txId: 'demo_' + U.uid() }); };
          root.querySelector('[data-cancel]').onclick = () => { close(); resolve({ ok: false, error: 'cancelled' }); };
        });
    });
  },
};

const Pay = {
  provider: MockProvider,
  monthKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1); },
  spentThisMonth(S) { return (S.purchases || []).filter((p) => p.month === this.monthKey()).reduce((s, p) => s + p.yen, 0); },
  async ensureAge(S) {
    if (S.ageBracket) return true;
    return new Promise((resolve) => {
      UI.modal(`
        <h3>年齢の確認</h3>
        <p>未成年の方は、月のご利用金額に上限があります。</p>
        <div class="col">
          <button class="btn" data-a="u16">16歳未満（月 ¥5,000 まで）</button>
          <button class="btn" data-a="u20">16〜19歳（月 ¥10,000 まで）</button>
          <button class="btn" data-a="adult">20歳以上</button>
          <button class="btn ghost" data-cancel>やめる</button>
        </div>`, (root, close) => {
        root.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => { S.ageBracket = b.dataset.a; close(); resolve(true); });
        root.querySelector('[data-cancel]').onclick = () => { close(); resolve(false); };
      });
    });
  },
  // Buy a gem pack. Paid gems are tracked separately from free gems (資金決済法: 有償/無償の区別).
  async buyPack(S, pack) {
    if (!(await this.ensureAge(S))) return false;
    const cap = AGE_CAPS[S.ageBracket];
    if (this.spentThisMonth(S) + pack.yen > cap) { UI.toast(`今月のご利用上限（¥${U.fmt(cap)}）を超えるため購入できません`); return false; }
    const res = await this.provider.purchase({ id: pack.id, label: `灯珠 ${pack.gems}個`, yen: pack.yen });
    if (!res.ok) return false;
    S.gemPaid += pack.gems;
    S.purchases.push({ tx: res.txId, id: pack.id, yen: pack.yen, gems: pack.gems, at: Date.now(), month: this.monthKey(), provider: this.provider.name });
    UI.toast(`灯珠 ${pack.gems}個 を受け取りました`);
    return true;
  },
};
