import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, formatDistanceToNow, shortAddr } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "join", type: "function", stateMutability: "nonpayable", inputs: [{ name: "referrer", type: "address" }], outputs: [] },
  { name: "deposit", type: "function", stateMutability: "payable", inputs: [], outputs: [] },
  { name: "getNetwork", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ name: "", type: "address[]" }] },
  { name: "getNode", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ name: "", type: "tuple", components: [{ name: "addr", type: "address" }, { name: "referrer", type: "address" }, { name: "directRefs", type: "uint256" }, { name: "totalNetwork", type: "uint256" }, { name: "joinedAt", type: "uint256" }] }] },
  { name: "registered", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalUsers", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "poolBalance", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "joinReward", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "referralReward", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#34d399";

export default function App() {
  const { address } = useAccount();
  const [referrer, setReferrer] = useState("");
  const [depositAmt, setDepositAmt] = useState("0.01");
  const [viewAddr, setViewAddr] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalUsers" });
  const { data: pool, refetch: refetchPool } = useReadContract({ address: ADDR, abi: ABI, functionName: "poolBalance" });
  const { data: joinReward } = useReadContract({ address: ADDR, abi: ABI, functionName: "joinReward" });
  const { data: refReward } = useReadContract({ address: ADDR, abi: ABI, functionName: "referralReward" });
  const { data: isReg, refetch: refetchReg } = useReadContract({ address: ADDR, abi: ABI, functionName: "registered", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: myNode, refetch: refetchNode } = useReadContract({ address: ADDR, abi: ABI, functionName: "getNode", args: address ? [address] : undefined, query: { enabled: !!address && !!isReg } });
  const { data: myNetwork } = useReadContract({ address: ADDR, abi: ABI, functionName: "getNetwork", args: address ? [address] : undefined, query: { enabled: !!address && !!isReg } });
  const { data: viewNode } = useReadContract({ address: ADDR, abi: ABI, functionName: "getNode", args: viewAddr.startsWith("0x") ? [viewAddr as `0x${string}`] : undefined, query: { enabled: viewAddr.startsWith("0x") } });

  useEffect(() => { if (isSuccess) { refetch(); refetchPool(); refetchReg(); refetchNode(); setReferrer(""); setTxHash(undefined); } }, [isSuccess]);

  const node = myNode as any;
  const network = (myNetwork as string[]) ?? [];
  const vNode = viewNode as any;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🌐 RefGraph</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} users • Pool: {formatUSDC(pool as bigint ?? BigInt(0))} USDC</div>
          </div>
          <ConnectButton />
        </div>

        {/* Rewards info */}
        <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
          <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: ACCENT }}>{formatUSDC(joinReward as bigint ?? BigInt(0))}</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Join Reward</div>
          </div>
          <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: ACCENT }}>{formatUSDC(refReward as bigint ?? BigInt(0))}</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Referral Reward</div>
          </div>
          <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: ACCENT }}>{formatUSDC(pool as bigint ?? BigInt(0))}</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Pool Balance</div>
          </div>
        </div>

        {!address ? (
          <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet first</div>
        ) : !isReg ? (
          /* Join form */
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20, marginBottom: 16 }}>
            <div style={{ color: "#e2e8f0", fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Join RefGraph</div>
            <div style={{ color: "#64748b", fontSize: 12, marginBottom: 14 }}>
              Get {formatUSDC(joinReward as bigint ?? BigInt(0))} USDC just for joining! Earn {formatUSDC(refReward as bigint ?? BigInt(0))} USDC for each user you refer.
            </div>
            <input value={referrer} onChange={e => setReferrer(e.target.value)} placeholder="Referrer address (optional, 0x...)..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 14 }} />
            <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "join", args: [referrer as `0x${string}` || "0x0000000000000000000000000000000000000000"] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ width: "100%", padding: 12, background: ACCENT, color: "#000", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 15 }}>
              {isPending ? "Joining..." : isSuccess ? "✅ Joined!" : "🌐 Join Network"}
            </button>
          </div>
        ) : (
          /* My stats */
          <div>
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 20, marginBottom: 16 }}>
              <div style={{ color: ACCENT, fontWeight: 700, fontSize: 16, marginBottom: 12 }}>My Network</div>
              {node && (
                <div style={{ display: "flex", gap: 14, marginBottom: 12 }}>
                  <div style={{ flex: 1, background: "#0f172a", borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: ACCENT }}>{node.directRefs.toString()}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Direct Refs</div>
                  </div>
                  <div style={{ flex: 1, background: "#0f172a", borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: ACCENT }}>{node.totalNetwork.toString()}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Total Network</div>
                  </div>
                  <div style={{ flex: 1, background: "#0f172a", borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
                    <div style={{ fontSize: 12, color: "#94a3b8" }}>Referrer</div>
                    <div style={{ fontSize: 11, color: ACCENT, marginTop: 2 }}>{node.referrer !== "0x0000000000000000000000000000000000000000" ? shortAddr(node.referrer) : "None"}</div>
                  </div>
                </div>
              )}
              {/* Referral link */}
              <div style={{ background: "#0f172a", borderRadius: 8, padding: "10px 12px" }}>
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Your referral address (share this):</div>
                <div style={{ fontSize: 12, color: ACCENT, fontFamily: "monospace", wordBreak: "break-all" }}>{address}</div>
              </div>
              {network.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Direct Referrals:</div>
                  {network.slice(0, 5).map((addr, i) => (
                    <div key={i} style={{ fontSize: 12, color: "#64748b", padding: "2px 0" }}>{shortAddr(addr)}</div>
                  ))}
                  {network.length > 5 && <div style={{ fontSize: 11, color: "#475569" }}>+{network.length - 5} more</div>}
                </div>
              )}
            </div>

            {/* Deposit */}
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 16 }}>
              <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Fund the reward pool</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input value={depositAmt} onChange={e => setDepositAmt(e.target.value)} type="number" step="0.01" style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13 }} />
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "deposit", value: parseEther(depositAmt) }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "9px 18px", background: ACCENT, color: "#000", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 13 }}>Deposit</button>
              </div>
            </div>

            {/* Look up any node */}
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 16 }}>
              <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 8 }}>Look up any address</div>
              <input value={viewAddr} onChange={e => setViewAddr(e.target.value)} placeholder="0x..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
              {vNode && vNode.addr !== "0x0000000000000000000000000000000000000000" && (
                <div style={{ marginTop: 10, fontSize: 12, color: "#94a3b8" }}>
                  {shortAddr(vNode.addr)} — Direct: {vNode.directRefs.toString()} • Network: {vNode.totalNetwork.toString()} • Joined {formatDistanceToNow(Number(vNode.joinedAt))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
