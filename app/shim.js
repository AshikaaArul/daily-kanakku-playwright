/* Daily Kanakku phone adapter: gives the shared app code phone versions of the features Claude provides on the web. */
window.DK_APP = true;
(function () {
  const P = () => (window.Capacitor && window.Capacitor.Plugins) || {};
  const native = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  // Save a file (CSV export, backup) and open Android's share sheet.
  const downloads = {
    async save({ filename, data }) {
      const { Filesystem, Share } = P();
      if (!native() || !Filesystem || !Share) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([data], { type: 'text/plain' }));
        a.download = filename; a.click(); return;
      }
      const r = await Filesystem.writeFile({ path: filename, data, directory: 'CACHE', encoding: 'utf8' });
      try { await Share.share({ title: filename, url: r.uri, dialogTitle: filename }); }
      catch (e) { if (!/cancel/i.test(String(e && e.message))) throw e; }
    }
  };

  // Voice input through Android's speech recognition, shaped like the web app's dictation.
  function makeDictation(SR) {
    const cb = { partial: [], final: [], state: [] };
    const emit = (k, v) => cb[k].forEach(f => { try { f(v); } catch (e) {} });
    let last = '', state = 'idle';
    const setState = s => { if (s === state) return; state = s; emit('state', { state: s }); };
    SR.addListener('partialResults', d => { last = (d.matches && d.matches[0]) || last; emit('partial', { text: last }); });
    SR.addListener('listeningState', d => {
      if (d.status === 'started') setState('listening');
      else { if (last) emit('final', { text: last }); last = ''; setState('idle'); }
    });
    return {
      onPartial: f => cb.partial.push(f), onFinal: f => cb.final.push(f), onState: f => cb.state.push(f),
      async start({ language }) {
        let perm = await SR.checkPermissions();
        if (perm.speechRecognition !== 'granted') perm = await SR.requestPermissions();
        if (perm.speechRecognition !== 'granted') { const e = new Error('no'); e.code = 'not_granted'; throw e; }
        last = ''; setState('listening');
        try {
          await SR.start({ language: language === 'ta' ? 'ta-IN' : 'en-IN', partialResults: true, popup: false, maxResults: 1 });
        } catch (e) {
          const hadText = !!last; if (last) emit('final', { text: last }); last = ''; setState('idle');
          if (!hadText) { const er = new Error('speech'); er.code = /language/i.test(String(e && e.message)) ? 'unavailable' : 'stopped'; throw er; }
        }
      },
      async stop() { try { await SR.stop(); } catch (e) {} if (state !== 'idle') { if (last) emit('final', { text: last }); last = ''; setState('idle'); } }
    };
  }
  // Laptop website: Chrome's built-in speech recognition, same shape.
  function makeWebDictation(Rec) {
    const cb = { partial: [], final: [], state: [] };
    const emit = (k, v) => cb[k].forEach(f => { try { f(v); } catch (e) {} });
    let r = null, state = 'idle';
    const setState = s => { if (s === state) return; state = s; emit('state', { state: s }); };
    return {
      onPartial: f => cb.partial.push(f), onFinal: f => cb.final.push(f), onState: f => cb.state.push(f),
      start({ language }) {
        return new Promise((resolve, reject) => {
          r = new Rec(); r.lang = language === 'ta' ? 'ta-IN' : 'en-IN'; r.interimResults = true; r.continuous = false;
          r.onstart = () => { setState('listening'); resolve(); };
          r.onresult = ev => { let fin = '', mid = '';
            for (let i = ev.resultIndex; i < ev.results.length; i++) { const x = ev.results[i]; (x.isFinal ? (fin += x[0].transcript) : (mid += x[0].transcript)); }
            if (fin) emit('final', { text: fin }); if (mid) emit('partial', { text: mid }); };
          r.onerror = e => { setState('idle'); const er = new Error(e.error); er.code = e.error === 'not-allowed' ? 'not_granted' : e.error === 'language-not-supported' ? 'unavailable' : 'stopped'; reject(er); };
          r.onend = () => setState('idle');
          try { r.start(); } catch (e) { reject(e); }
        });
      },
      async stop() { try { r && r.stop(); } catch (e) {} }
    };
  }
  let dictation;
  window.claude = {
    async use(name) {
      if (name === 'downloads') return downloads;
      if (name === 'dictation') {
        if (dictation !== undefined) return dictation;
        const SR = P().SpeechRecognition;
        const WR = window.SpeechRecognition || window.webkitSpeechRecognition;
        try { dictation = native() ? (SR && (await SR.available()).available ? makeDictation(SR) : null) : (WR ? makeWebDictation(WR) : null); } catch (e) { dictation = null; }
        return dictation;
      }
      if ((name === 'user' || name === 'db') && window.DKCloud) {
        const u = await window.DKCloud.ready;
        if (!u) return null; // not signed in: entries stay on this device
        return name === 'user' ? window.DKCloud.userApi : window.DKCloud.dbApi;
      }
      return null; // no Claude translation outside Claude: the built-in word list is used
    }
  };
})();
