'use client';

import {
  FormEvent,
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type SecurityType = "WPA3" | "WPA2" | "WPA" | "WEP" | "Open";

type Network = {
  id: string;
  ssid: string;
  password: string;
  security: SecurityType;
  note: string;
  createdAt: number;
  lastUpdated: number;
};

const STORAGE_KEY = "wifi-password-vault";

const securityOptions: SecurityType[] = ["WPA3", "WPA2", "WPA", "WEP", "Open"];

const emptyForm = {
  ssid: "",
  password: "",
  security: securityOptions[0] as SecurityType,
  note: "",
};

export default function Home() {
  const [networks, setNetworks] = useState<Network[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const hasReadStorage = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: Network[] = JSON.parse(stored);
        startTransition(() => {
          setNetworks(parsed);
        });
      }
    } catch {
      // Ignore malformed local storage content and start fresh.
    } finally {
      hasReadStorage.current = true;
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (!hasReadStorage.current) {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(networks));
  }, [networks]);

  const sortedNetworks = useMemo(
    () =>
      [...networks].sort((a, b) => {
        if (a.lastUpdated === b.lastUpdated) {
          return a.ssid.localeCompare(b.ssid);
        }
        return b.lastUpdated - a.lastUpdated;
      }),
    [networks],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!form.ssid.trim()) {
      setError("Network name (SSID) is required.");
      return;
    }
    if (!form.password.trim() && form.security !== "Open") {
      setError("Password is required for secured networks.");
      return;
    }

    const now = Date.now();
    const network: Network = {
      id: crypto.randomUUID(),
      ssid: form.ssid.trim(),
      password: form.password,
      security: form.security,
      note: form.note.trim(),
      createdAt: now,
      lastUpdated: now,
    };

    setNetworks((previous) => [network, ...previous]);
    setForm(emptyForm);
  };

  const handleRemove = (id: string) => {
    setNetworks((previous) => previous.filter((network) => network.id !== id));
    if (copiedId === id) {
      setCopiedId(null);
    }
  };

  const handleCopy = async (network: Network) => {
    try {
      await navigator.clipboard.writeText(network.password);
      setCopiedId(network.id);
      setTimeout(() => {
        setCopiedId((current) => (current === network.id ? null : current));
      }, 2000);
    } catch {
      setError("Clipboard copy failed. Try again or copy manually.");
    }
  };

  const lastSaved = useMemo(() => {
    if (!networks.length) return null;
    const latest = networks.reduce((mostRecent, candidate) =>
      candidate.lastUpdated > mostRecent.lastUpdated ? candidate : mostRecent,
    );
    return new Date(latest.lastUpdated).toLocaleString();
  }, [networks]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-slate-100">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-6 py-12 sm:px-10 lg:px-20">
        <header className="flex flex-col gap-4">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-slate-800/60 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-slate-300 ring-1 ring-slate-700/80">
            Secure Wi-Fi Vault
          </div>
          <h1 className="text-3xl font-bold sm:text-4xl">
            Store and share Wi-Fi passwords without sending screenshots.
          </h1>
          <p className="max-w-2xl text-sm text-slate-300 sm:text-base">
            Keep track of your home, office, and guest networks in one secure
            place. Everything lives in your browser, so only you have access to
            the passwords saved here.
          </p>
          {lastSaved ? (
            <p className="text-xs text-slate-400">
              Last updated {lastSaved}
            </p>
          ) : null}
        </header>

        <section className="grid gap-6 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/40 backdrop-blur-lg sm:grid-cols-[1.1fr_0.9fr] sm:p-10">
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-6 text-slate-200"
          >
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold sm:text-xl">
                Add a network
              </h2>
              <p className="text-xs text-slate-400 sm:text-sm">
                Fill in the details the same way they appear on the router
                label. You can add an optional note like the router location or
                guest policy.
              </p>
            </div>

            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Network name (SSID)
              <input
                className="rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 py-2 text-base font-normal text-slate-100 outline-none ring-0 transition focus:border-slate-400/80 focus:bg-slate-950 focus:ring-2 focus:ring-slate-500/60"
                placeholder="Example: Studio Mesh 5G"
                value={form.ssid}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    ssid: event.target.value,
                  }))
                }
                required
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Password
                <input
                  className="rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 py-2 text-base font-normal text-slate-100 outline-none ring-0 transition focus:border-slate-400/80 focus:bg-slate-950 focus:ring-2 focus:ring-slate-500/60"
                  placeholder="Example: st#dio-2024!"
                  type="text"
                  value={form.password}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      password: event.target.value,
                    }))
                  }
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Security
                <select
                  className="rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 py-2 text-base font-normal text-slate-100 outline-none ring-0 transition focus:border-slate-400/80 focus:bg-slate-950 focus:ring-2 focus:ring-slate-500/60"
                  value={form.security}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      security: event.target.value as SecurityType,
                    }))
                  }
                >
                  {securityOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Note (optional)
              <textarea
                className="min-h-[108px] rounded-xl border border-slate-700/80 bg-slate-950/60 px-3 py-2 text-base font-normal text-slate-100 outline-none ring-0 transition focus:border-slate-400/80 focus:bg-slate-950 focus:ring-2 focus:ring-slate-500/60"
                placeholder="Example: Guest network for visitors only."
                value={form.note}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    note: event.target.value,
                  }))
                }
              />
            </label>

            {error ? (
              <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-200 ring-1 ring-rose-500/30">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold tracking-wide text-slate-950 transition hover:bg-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-sky-400 focus-visible:ring-offset-slate-950"
            >
              Save network
            </button>
          </form>

          <div className="flex flex-col gap-4">
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold sm:text-xl">
                How to find your current Wi-Fi password
              </h2>
              <p className="text-xs text-slate-400 sm:text-sm">
                Use the steps below to grab the password once, then keep it in
                this vault for next time.
              </p>
            </div>

            <div className="grid gap-3 text-sm text-slate-200">
              <div className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4">
                <h3 className="font-semibold text-slate-50">macOS</h3>
                <p className="mt-1 text-slate-300">
                  Open Spotlight (`⌘ + Space`) and search for Keychain Access.
                  Find your network name, double-click it, and enable “Show
                  password” (you’ll be prompted for your Mac password).
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4">
                <h3 className="font-semibold text-slate-50">Windows</h3>
                <p className="mt-1 text-slate-300">
                  Open the Control Panel → Network and Sharing Center → Change
                  adapter settings. Right-click your Wi-Fi network, choose
                  Status → Wireless Properties → Security, then check “Show
                  characters”.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4">
                <h3 className="font-semibold text-slate-50">Router admin page</h3>
                <p className="mt-1 text-slate-300">
                  Most routers print the admin address on the back (often
                  http://192.168.0.1). Log in, navigate to the Wireless settings
                  page, and reveal the password.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-50">
                Saved networks
              </h2>
              <p className="text-sm text-slate-400">
                Everything stays on this device. Share passwords quickly with
                the copy button.
              </p>
            </div>
            <p className="text-xs text-slate-500">
              Tip: add guest networks separately so you can rotate them easily.
            </p>
          </div>

          {sortedNetworks.length ? (
            <ul className="grid gap-4 md:grid-cols-2">
              {sortedNetworks.map((network) => (
                <li
                  key={network.id}
                  className="flex flex-col gap-4 rounded-3xl border border-slate-800/80 bg-slate-900/70 p-5 shadow-lg shadow-slate-950/40 backdrop-blur"
                >
                  <header className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                      <span className="text-base font-semibold text-slate-50">
                        {network.ssid}
                      </span>
                      <span className="text-xs uppercase tracking-[0.2em] text-slate-400">
                        {network.security}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(network.id)}
                      className="rounded-lg border border-slate-700/70 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-300 transition hover:border-rose-500/60 hover:text-rose-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                    >
                      Remove
                    </button>
                  </header>

                  <div className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Password
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(network)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                      >
                        {copiedId === network.id ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <p className="mt-2 break-words font-mono text-sm text-slate-100">
                      {network.password || "—"}
                    </p>
                  </div>

                  {network.note ? (
                    <div className="rounded-2xl border border-slate-800/60 bg-slate-950/40 p-4">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Note
                      </span>
                      <p className="mt-2 text-sm text-slate-200">
                        {network.note}
                      </p>
                    </div>
                  ) : null}

                  <footer className="text-xs text-slate-500">
                    Updated{" "}
                    {new Date(network.lastUpdated).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </footer>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-700/80 bg-slate-900/40 p-10 text-center text-slate-400">
              No networks saved yet. Add your first Wi-Fi above to keep it handy
              and shareable.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
