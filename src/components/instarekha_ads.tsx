import { useEffect } from "react";

type AdUnitName = "native" | "468x60" | "160x300" | "320x50" | "160x600" | "300x250" | "728x90";

const iframeUnits: Record<Exclude<AdUnitName, "native">, { key: string; width: number; height: number }> = {
  "468x60": { key: "7a7427ce014641e56bfea23384d25498", width: 468, height: 60 },
  "160x300": { key: "8199dabd0a1de6e9f13eb204bb42d3fc", width: 160, height: 300 },
  "320x50": { key: "159eeb7bacbcd50fc0ee10ab2650efad", width: 320, height: 50 },
  "160x600": { key: "893583a8253586e5ec2993c1bf5fef99", width: 160, height: 600 },
  "300x250": { key: "d4703424559bd2882a87bc598c74d0dc", width: 300, height: 250 },
  "728x90": { key: "913c6d057185335177f0a3e0c4d27dd8", width: 728, height: 90 },
};

const appendScript = (parent: HTMLElement, src: string, async = true) => {
  const script = document.createElement("script");
  script.src = src;
  script.async = async;
  script.setAttribute("data-cfasync", "false");
  parent.appendChild(script);
  return script;
};

/** Loads page-level formats only on public information pages, never on analyzer routes. */
export function PublicAdScripts() {
  useEffect(() => {
    const popunder = appendScript(document.head, "https://afders.org/1/8627f719fb5647ae35a42e7ad1e02c1a");
    const socialBar = appendScript(document.body, "https://bicea.org/14/df7ffec92b2240850cd9235b069a1406");
    return () => {
      popunder.remove();
      socialBar.remove();
    };
  }, []);
  return null;
}

export function AdUnit({ unit }: { unit: AdUnitName }) {
  useEffect(() => {
    const host = document.getElementById(unit === "native" ? "instarekha-ad-" + unit : "instarekha-ad-frame-" + unit);
    if (!host) return;
    if (unit === "native") {
      const script = appendScript(host, "https://bicea.org/21/e9a32064f3db26f6bc3b44177aa62d7f");
      script.setAttribute("fetchpriority", "high");
      return () => { script.remove(); host.replaceChildren(); };
    }
    const config = iframeUnits[unit];
    const adWindow = window as Window & { atOptions?: Record<string, unknown> };
    adWindow.atOptions = {
      key: config.key,
      format: "iframe",
      height: config.height,
      width: config.width,
      params: {},
    };
    const loader = appendScript(host, "https://bicea.org/22/" + config.key);
    return () => {
      loader.remove();
      host.replaceChildren();
      if (adWindow.atOptions?.key === config.key) delete adWindow.atOptions;
    };
  }, [unit]);

  return (
    <aside id={"instarekha-ad-" + unit} className={"ad-slot ad-slot-" + unit} aria-label="Advertisement">
      <span className="ad-slot-label">Advertisement</span>
      {unit === "native"
        ? <div id="container-e9a32064f3db26f6bc3b44177aa62d7f" className="ad-slot-frame" />
        : <div id={"instarekha-ad-frame-" + unit} className="ad-slot-frame" />}
    </aside>
  );
}

export function Smartlink() {
  return <a href="https://arwf.org/4/125e36cbd28856aab6b12d6c96fa8863" target="_blank" rel="sponsored noopener noreferrer">Sponsored link</a>;
}
