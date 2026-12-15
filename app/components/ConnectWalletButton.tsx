"use client";

import Link from "@/app/i18n/Link";
import { useMessages } from "@/app/i18n/client";
import { useWallet } from "@/app/providers/Web3Providers";
import { shortAddress } from "@/app/lib/format";

export function ConnectWalletButton() {
  const { address, chainId, chain, error, switchToAgung } = useWallet();
  const launch = useMessages()?.nav.launchApp ?? "Launch app";

  return (
    <div className="wallet-control">
      {!address ? (
        // The site's call to action is the app; connecting happens there.
        <Link href="/app" className="header-action header-action--primary">{launch}</Link>
      ) : chainId !== chain.chainId ? (
        <button type="button" onClick={() => void switchToAgung()} className="header-action header-action--warn">
          {/* Phones get the short label: the long one pushes the menu button off the header. */}
          <span className="wallet-control__long">Switch to {chain.name}</span>
          <span className="wallet-control__short">Switch network</span>
        </button>
      ) : (
        <Link href="/app" className="header-action mono" title={`Open the app as ${address}`}>
          <span className="wallet-control__long">{shortAddress(address)} · </span>App
        </Link>
      )}
      {error && (
        <span role="alert" className="wallet-control__error">
          {error}
        </span>
      )}
    </div>
  );
}
