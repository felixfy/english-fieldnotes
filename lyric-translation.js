// Called only by the explicit lyrics translation action. No network work runs at load time.
(() => {
  const languages = { sourceLanguage: "en", targetLanguage: "zh" };
  const encoder = new TextEncoder();
  let localSession;

  function abortReason(signal) {
    return signal.reason || new DOMException("翻译已取消。", "AbortError");
  }

  // availability() does not take an AbortSignal, so also stop awaiting on cancellation.
  async function withDeadline(operation, outerSignal, milliseconds) {
    const controller = new AbortController();
    const cancel = () => controller.abort(abortReason(outerSignal));
    if (outerSignal?.aborted) throw abortReason(outerSignal);
    outerSignal?.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(() => {
      controller.abort(new DOMException("翻译请求超时，请稍后重试。", "TimeoutError"));
    }, milliseconds);
    let onAbort;
    try {
      const cancelled = new Promise((_, reject) => {
        onAbort = () => reject(abortReason(controller.signal));
        controller.signal.addEventListener("abort", onAbort, { once: true });
      });
      return await Promise.race([operation(controller.signal), cancelled]);
    } finally {
      clearTimeout(timer);
      controller.signal.removeEventListener("abort", onAbort);
      outerSignal?.removeEventListener("abort", cancel);
    }
  }

  async function translateLocally(text, signal) {
    const api = window.Translator;
    if (!api?.availability || !api.create) return null;
    if (!localSession) {
      if (await api.availability(languages) !== "available") return null;
      if (signal.aborted) throw abortReason(signal);
      localSession = api.create(languages).catch(error => {
        localSession = undefined;
        throw error;
      });
    }
    const session = await localSession;
    if (signal.aborted) throw abortReason(signal);
    const result = await session.translate(text, { signal });
    return typeof result === "string" ? result.trim() : null;
  }

  function onlineSegments(text) {
    // MyMemory's GET endpoint limits q to 500 UTF-8 bytes per request.
    if (encoder.encode(text).length <= 500) return [text];
    const segments = [];
    let current = "";
    for (const word of text.split(/\s+/)) {
      if (encoder.encode(word).length > 500) {
        throw new Error("歌词中有一段连续文字过长，请拆成较短的英文词句。");
      }
      const next = current ? current + " " + word : word;
      if (encoder.encode(next).length > 500) {
        segments.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) segments.push(current);
    return segments;
  }

  async function translateOnline(segment, signal) {
    const url = new URL("https://api.mymemory.translated.net/get");
    url.searchParams.set("langpair", "en|zh-CN");
    url.searchParams.set("q", segment);
    const quotaMessage = "MyMemory 翻译额度已用完或请求过于频繁，请稍后再试。";
    let response;
    try {
      response = await fetch(url, {
        signal, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store"
      });
    } catch (error) {
      if (signal.aborted) throw abortReason(signal);
      throw new Error("无法连接 MyMemory，请检查网络后重试。");
    }
    if (response.status === 429) throw new Error(quotaMessage);
    if (!response.ok) throw new Error("MyMemory 暂时无法翻译，请稍后再试。");
    let data;
    try {
      data = await response.json();
    } catch {
      if (signal.aborted) throw abortReason(signal);
      throw new Error("MyMemory 返回了无法读取的结果，请重试。");
    }
    if (data?.quotaFinished === true || Number(data?.responseStatus) === 429) {
      throw new Error(quotaMessage);
    }
    const result = data?.responseData?.translatedText;
    if (Number(data?.responseStatus) !== 200 || typeof result !== "string" || !result.trim()) {
      throw new Error("MyMemory 没有返回这句的译文，请稍后再试。");
    }
    return result.trim();
  }

  async function translateLine(line, { signal } = {}) {
    if (signal?.aborted) throw abortReason(signal);
    if (typeof line !== "string") throw new TypeError("请输入一行英文歌词。");
    const text = line.trim();
    if (!text) return "";
    try {
      const local = await withDeadline(s => translateLocally(text, s), signal, 5000);
      if (local) return local;
    } catch {
      if (signal?.aborted) throw abortReason(signal);
    }
    const parts = [];
    for (const segment of onlineSegments(text)) {
      parts.push(await withDeadline(s => translateOnline(segment, s), signal, 15000));
    }
    return parts.join(" ");
  }

  window.lyricTranslator = { translateLine };
})();
