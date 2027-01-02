// ============================================================================
// Nawab Kurta — Shared Core Engine (Firebase Cloud Sync, Recycle Bin, Receipt & Modals)
// ============================================================================
// 1. Firebase ESM imports are loaded dynamically inside bootFirebase() so offline mode never breaks the app.
let fbApp = null;
let fbFs = null;

// 1. Inject Shared Modals (Cloud Settings, Confirm, PIN Lock, Recycle Bin)
function injectSharedModals() {
    if (document.getElementById('cloud-modal')) return;
    if (!document.getElementById('nk-pin-anim-styles')) {
        const styleEl = document.createElement('style');
        styleEl.id = 'nk-pin-anim-styles';
        styleEl.textContent = `
            @keyframes nkPinShake {
                0%, 100% { transform: translateX(0); }
                15%, 45%, 75% { transform: translateX(-8px); }
                30%, 60%, 90% { transform: translateX(8px); }
            }
            @keyframes nkPinPop {
                0% { transform: scale(0.75); opacity: 0; }
                60% { transform: scale(1.06); opacity: 1; }
                100% { transform: scale(1); opacity: 1; }
            }
            @keyframes nkCheckDraw {
                to { stroke-dashoffset: 0; }
            }
            .nk-pin-shake {
                animation: nkPinShake 0.45s cubic-bezier(.36,.07,.19,.97) both;
            }
            .nk-pin-pop {
                animation: nkPinPop 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
            .nk-check-path {
                stroke-dasharray: 40;
                stroke-dashoffset: 40;
                animation: nkCheckDraw 0.38s ease-out 0.12s forwards;
            }
        `;
        document.head.appendChild(styleEl);
    }

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `<!-- 7. Cloud Settings, Firebase Config & Backup Modal -->
    <div id="cloud-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 hidden flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col" onclick="event.stopPropagation()">
            <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div class="flex items-center gap-2.5">
                    <i data-lucide="cloud-cog" class="w-5 h-5 text-brand-400"></i>
                    <div>
                        <h3 id="modal-header-title" class="font-bold text-sm">Firebase Cloud Sync (/nawab_kurta)</h3>
                        <p id="modal-header-sub" class="text-[11px] text-slate-400">Project: pos-app-cf53e • Collection: /nawab_kurta/{document}</p>
                    </div>
                </div>
                <button type="button" onclick="window.closeCloudModal()" class="text-slate-400 hover:text-white p-1 rounded-lg">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>

            <div class="p-6 overflow-y-auto space-y-5 text-sm">
                <!-- Live Cloud Connection Status Banner -->
                <div class="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Status:</span>
                            <span id="modal-cloud-status" class="text-xs font-bold text-emerald-700">Connected: /nawab_kurta (pos-app-cf53e)</span>
                        </div>
                        <div class="text-xs text-slate-600 mt-1">
                            Collection Path: <code id="modal-uid-text" class="px-1.5 py-0.5 bg-white border border-emerald-200 rounded font-mono text-[11px] select-all">/nawab_kurta/{document}</code>
                            <span id="modal-doc-counter" class="ml-1.5 px-2 py-0.5 bg-emerald-600 text-white rounded-full text-[10px] font-bold">0 docs</span>
                        </div>
                        <div id="modal-last-ping" class="text-[11px] text-slate-500 mt-1">Real-time sync active across all devices.</div>
                    </div>
                    <div class="flex flex-col gap-1.5 flex-shrink-0">
                        <button type="button" onclick="window.pingCloudSync()" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm">
                            <i data-lucide="activity" class="w-4 h-4"></i>
                            Test Cloud Sync (Ping)
                        </button>
                        <button type="button" onclick="window.forcePushLocalToCloud()" class="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm">
                            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
                            Force Push Local to Cloud
                        </button>
                        <button type="button" onclick="window.confirmWipeAllData()" class="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            Wipe All Shop Data (Start Fresh)
                        </button>
                    </div>
                </div>

                <!-- Editable Shop Profile Settings (Synced to /nawab_kurta/shop_settings) -->
                <form onsubmit="window.saveShopBranding(event)" class="space-y-3 bg-slate-50/80 p-4 rounded-xl border border-slate-200/90">
                    <div class="flex items-center justify-between">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Shop Profile (Synced to /nawab_kurta/shop_settings)</h4>
                        <span class="text-[11px] text-emerald-600 font-semibold">Click any field below to edit</span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label for="shopNameInput" class="block text-xs font-semibold text-slate-700 mb-1">Shop / Receipt Title</label>
                            <input type="text" id="shopNameInput" autocomplete="off" spellcheck="false" placeholder="e.g. NAWAB KURTA" class="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 shadow-2xs">
                        </div>
                        <div>
                            <label for="shopSubInput" class="block text-xs font-semibold text-slate-700 mb-1">Shop Address & Phone</label>
                            <input type="text" id="shopSubInput" autocomplete="off" spellcheck="false" placeholder="e.g. Shaheen Bagh, New Delhi • Ph: +91..." class="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 shadow-2xs">
                        </div>
                    </div>
                    <div>
                        <label for="shopGstInput" class="block text-xs font-semibold text-slate-700 mb-1">GSTIN / Udyam / Tax Registration Number</label>
                        <input type="text" id="shopGstInput" autocomplete="off" spellcheck="false" placeholder="e.g. GSTIN: 07AABCN1234F1Z5 or UDYAM-DL-..." class="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 shadow-2xs">
                    </div>
                    <div class="flex justify-end pt-1">
                        <button type="submit" class="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-sm">
                            <i data-lucide="save" class="w-3.5 h-3.5"></i>
                            Save Shop Profile to /nawab_kurta
                        </button>
                    </div>
                </form>

                <!-- JSON Backup & Restore Utilities -->
                <div class="space-y-2 border-t border-slate-200 pt-4">
                    <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400">Database Snapshot Backup & Restore (JSON)</h4>
                    <div class="flex flex-wrap items-center gap-2.5">
                        <button type="button" onclick="window.exportBackupJSON()" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition flex items-center gap-1.5">
                            <i data-lucide="download-cloud" class="w-4 h-4 text-brand-600"></i>
                            Download Full JSON Backup
                        </button>
                        <label class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 cursor-pointer">
                            <i data-lucide="upload-cloud" class="w-4 h-4 text-emerald-600"></i>
                            <span>Restore from JSON File</span>
                            <input type="file" accept=".json" onchange="window.importBackupJSON(event)" class="hidden">
                        </label>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 8. Custom In-App Confirmation Modal (No native window.confirm) -->
    <div id="confirm-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[60] hidden flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 p-6 space-y-4">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
                    <i data-lucide="alert-octagon" class="w-5 h-5"></i>
                </div>
                <div>
                    <h3 id="confirm-modal-title" class="font-bold text-slate-900 text-sm">Confirm Action</h3>
                    <p id="confirm-modal-desc" class="text-xs text-slate-500 mt-1">Are you sure you want to proceed?</p>
                </div>
            </div>
            <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onclick="window.closeConfirmModal()" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">Cancel</button>
                <button type="button" id="confirm-modal-action-btn" class="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-sm">Confirm</button>
            </div>
        </div>
    </div>

    <!-- 10. Zero-Hint Password Modal Exclusively for Cloud Settings (#pinLockModal) -->
    <div id="pinLockModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 hidden flex items-center justify-center p-4">
        <div id="pinLockCard" class="relative bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden transition-all duration-300" onclick="event.stopPropagation()">
            <div id="pinLockHeader" class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between transition-colors duration-300">
                <div class="flex items-center gap-2">
                    <i data-lucide="lock" class="w-4 h-4 text-amber-400"></i>
                    <h3 class="font-bold text-sm">Enter Password</h3>
                </div>
                <button type="button" onclick="window.closePinLockModal()" class="text-slate-400 hover:text-white p-1 rounded-lg">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            <form id="pinLockForm" onsubmit="window.verifyDynamicPin(event)" class="p-6 space-y-4">
                <div>
                    <label for="pinLockInput" class="block text-xs font-semibold text-slate-700 mb-2 text-center">Authentication Required</label>
                    <input type="password" id="pinLockInput" inputmode="numeric" maxlength="4" required autocomplete="off" placeholder="••••" class="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-center text-xl font-extrabold tracking-[0.5em] text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:bg-white transition-all">
                    <div id="pinLockError" class="hidden mt-3 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-extrabold tracking-wide uppercase nk-pin-pop">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                        <span>Access Denied</span>
                    </div>
                </div>
                <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button type="button" onclick="window.closePinLockModal()" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">Cancel</button>
                    <button type="submit" class="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5">
                        <i data-lucide="unlock" class="w-3.5 h-3.5 text-emerald-400"></i>
                        <span>Unlock</span>
                    </button>
                </div>
            </form>
            <!-- Access Approved Animated Overlay -->
            <div id="pinLockSuccessOverlay" class="hidden absolute inset-0 bg-emerald-600/95 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 z-10">
                <div class="w-16 h-16 rounded-full bg-white/20 border-2 border-white/60 flex items-center justify-center mb-3 nk-pin-pop">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="w-9 h-9 text-white"><path class="nk-check-path" d="M5 13l4 4L19 7"/></svg>
                </div>
                <span class="text-sm font-extrabold tracking-widest uppercase nk-pin-pop">Access Approved</span>
                <span class="text-[11px] text-emerald-100 mt-1">Unlocking Cloud Settings...</span>
            </div>
        </div>
    </div>

    <!-- Recycle Bin Modal (Auto-delete after 30 days) -->
    <div id="bin-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 hidden flex items-center justify-center p-4" onclick="window.closeBinModal()">
        <div class="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col" onclick="event.stopPropagation()">
            <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div class="flex items-center gap-2.5">
                    <span class="text-rose-400"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 flex-shrink-0"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg></span>
                    <div>
                        <h3 class="font-bold text-sm">Recycle Bin</h3>
                        <p class="text-[11px] text-slate-400">Deleted bills &amp; Udhaar • Auto-deleted permanently after 30 days</p>
                    </div>
                </div>
                <button type="button" onclick="window.closeBinModal()" class="text-slate-400 hover:text-white p-1 rounded-lg">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>

            <div class="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-1.5">
                    <button type="button" id="bin-tab-ALL" onclick="window.setBinFilter('ALL')" class="bin-tab-btn px-3 py-1.5 rounded-lg font-bold bg-slate-900 text-white transition">All</button>
                    <button type="button" id="bin-tab-sales" onclick="window.setBinFilter('sales')" class="bin-tab-btn px-3 py-1.5 rounded-lg font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition">Bills</button>
                    <button type="button" id="bin-tab-udhaar" onclick="window.setBinFilter('udhaar')" class="bin-tab-btn px-3 py-1.5 rounded-lg font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition">Udhaar</button>
                </div>
                <button type="button" onclick="window.confirmEmptyBin()" class="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg font-bold transition flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                    <span>Empty Bin</span>
                </button>
            </div>

            <div id="bin-items-list" class="p-4 overflow-y-auto space-y-2.5 flex-1 min-h-[240px] bg-slate-50/40"></div>

            <div class="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                <span id="bin-count-summary">0 items in bin</span>
                <button type="button" onclick="window.closeBinModal()" class="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs">Close</button>
            </div>
        </div>
    </div>

    <!-- 5. Printable Digital Receipt / Invoice Modal -->
    <div id="receipt-modal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 hidden flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div class="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between no-print">
                <span class="font-semibold text-sm flex items-center gap-2">
                    <i data-lucide="check-circle" class="w-4 h-4 text-emerald-400"></i> <span id="rcpt-modal-title">Tax Invoice / Receipt</span>
                </span>
                <button type="button" onclick="window.closeReceiptModal()" class="text-slate-400 hover:text-white">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            
            <!-- Printable Receipt Area -->
            <div id="printable-receipt" class="p-6 space-y-4 text-slate-800 bg-white">
                <div class="text-center border-b border-dashed border-slate-300 pb-4">
                    <h2 id="rcpt-shop-title" class="text-xl font-bold tracking-tight text-slate-900">NAWAB KURTA</h2>
                    <p id="rcpt-shop-sub" class="text-xs text-slate-500">Shaheen Bagh, New Delhi • Ph: +91 98765 43210</p>
                    <p id="rcpt-shop-gst" class="text-[11px] text-slate-400 font-mono mt-0.5">GSTIN: 07AABCN1234F1Z5</p>
                    <span id="rcpt-invoice-no" class="inline-block mt-2 text-xs font-mono bg-slate-100 px-2.5 py-0.5 rounded font-bold">INV-0000</span>
                </div>

                <div class="flex justify-between text-xs text-slate-600 border-b border-dashed border-slate-200 pb-3">
                    <div>
                        <span class="text-slate-400 block">Billed To:</span>
                        <strong id="rcpt-customer" class="text-slate-800">Walk-in Customer</strong>
                        <div id="rcpt-phone" class="text-slate-500"></div>
                    </div>
                    <div class="text-right">
                        <span class="text-slate-400 block">Date & Payment:</span>
                        <strong id="rcpt-date" class="text-slate-800"></strong>
                        <div id="rcpt-mode" class="font-semibold text-brand-600">Cash</div>
                    </div>
                </div>

                <table class="w-full text-xs">
                    <thead>
                        <tr class="border-b border-slate-200 text-slate-400 uppercase">
                            <th class="py-1.5 text-left">Item</th>
                            <th class="py-1.5 text-center">Qty</th>
                            <th class="py-1.5 text-right">Rate</th>
                            <th class="py-1.5 text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody id="rcpt-items-body" class="divide-y divide-slate-100"></tbody>
                </table>

                <div class="border-t border-dashed border-slate-300 pt-3 space-y-1 text-xs">
                    <div class="flex justify-between text-slate-600">
                        <span>Subtotal</span>
                        <span id="rcpt-subtotal">₹0</span>
                    </div>
                    <div class="flex justify-between text-emerald-600">
                        <span>Discount</span>
                        <span id="rcpt-discount">- ₹0</span>
                    </div>
                    <div id="rcpt-exchange-row" class="hidden flex justify-between text-indigo-700 font-semibold">
                        <span id="rcpt-exchange-label">Less Exchange Credit</span>
                        <span id="rcpt-exchange-credit">- ₹0</span>
                    </div>
                    <div class="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-200">
                        <span>Grand Total</span>
                        <span id="rcpt-total">₹0</span>
                    </div>
                    <div id="rcpt-advance-rows" class="hidden pt-1.5 mt-1.5 border-t border-dashed border-slate-200 space-y-1">
                        <div class="flex justify-between text-emerald-700 font-semibold">
                            <span>Advance Paid</span>
                            <span id="rcpt-advance-paid">₹0</span>
                        </div>
                        <div class="flex justify-between text-rose-600 font-bold text-sm">
                            <span>Remaining Balance Due</span>
                            <span id="rcpt-balance-due">₹0</span>
                        </div>
                    </div>
                </div>

                <div id="rcpt-gst-box" class="hidden pt-2.5 mt-2 border-t border-dashed border-slate-200 text-[11px] text-slate-600 space-y-1 bg-slate-50/80 p-2.5 rounded-xl">
                    <div class="font-bold text-slate-700 uppercase tracking-wider text-[10px]">GST Summary (Inclusive in Total)</div>
                    <div class="flex justify-between"><span>Taxable Value</span><span id="rcpt-taxable-val" class="font-semibold text-slate-800">₹0.00</span></div>
                    <div class="flex justify-between"><span>CGST</span><span id="rcpt-cgst-val" class="font-semibold text-slate-800">₹0.00</span></div>
                    <div class="flex justify-between"><span>SGST</span><span id="rcpt-sgst-val" class="font-semibold text-slate-800">₹0.00</span></div>
                    <div class="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200"><span>Total GST</span><span id="rcpt-total-gst">₹0.00</span></div>
                </div>

                <div class="text-center pt-3 border-t border-dashed border-slate-200">
                    <p class="text-[11px] text-slate-500">Thank you for shopping at Nawab Kurta! Visit again.</p>
                </div>
            </div>

            <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-200 space-y-2.5 no-print">
                <div class="flex items-center justify-between gap-2">
                    <label for="rcpt-print-size" class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                        <i data-lucide="ruler" class="w-3.5 h-3.5 text-brand-600"></i> Print Size:
                    </label>
                    <select id="rcpt-print-size" onchange="localStorage.setItem('nk_rcpt_print_size', this.value)" class="flex-1 max-w-[230px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500">
                        <option value="58mm" selected>58mm Thermal (2-Inch POSiFLOW)</option>
                        <option value="80mm">80mm Thermal Roll (3-Inch)</option>
                        <option value="A5">A5 Half-Page Invoice</option>
                        <option value="A4">A4 Full-Page Invoice</option>
                    </select>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <button type="button" onclick="window.shareReceiptWhatsApp()" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm">
                        <i data-lucide="share-2" class="w-4 h-4"></i> WhatsApp
                    </button>
                    <div class="flex items-center gap-2">
                        <button type="button" onclick="window.printFormattedReceipt()" class="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm">
                            <i data-lucide="printer" class="w-4 h-4"></i> Print Receipt
                        </button>
                        <button type="button" onclick="window.closeReceiptModal()" class="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl">Done</button>
                    </div>
                </div>
            </div>
        </div>
    </div>`;
    const toastEl = document.getElementById('toast-container');
    while (wrapper.firstChild) {
        if (toastEl && toastEl.parentNode) {
            toastEl.parentNode.insertBefore(wrapper.firstChild, toastEl);
        } else {
            document.body.appendChild(wrapper.firstChild);
        }
    }
}

// 2. Core State, Utilities, PIN Gate, Date Helpers & Recycle Bin
const LOCAL_CACHE_KEY = 'nawab_kurta_live_cache_v2';

        // Zero-Hint Dynamic Password Gate (Strictly for Cloud Settings)
        let pendingPinCallback = null;

        window.getDynamicPassword = () => {
            const now = new Date();
            return String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
        };

        window.requireCloudPin = (callback) => {
            pendingPinCallback = callback;
            const inpEl = document.getElementById('pinLockInput');
            const errEl = document.getElementById('pinLockError');
            const cardEl = document.getElementById('pinLockCard');
            const hdrEl = document.getElementById('pinLockHeader');
            const okEl = document.getElementById('pinLockSuccessOverlay');
            const modal = document.getElementById('pinLockModal');

            if (inpEl) {
                inpEl.value = '';
                inpEl.classList.remove('border-rose-500', 'ring-2', 'ring-rose-400', 'bg-rose-50');
            }
            if (errEl) errEl.classList.add('hidden');
            if (okEl) okEl.classList.add('hidden');
            if (cardEl) cardEl.classList.remove('nk-pin-shake', 'ring-2', 'ring-rose-500');
            if (hdrEl) {
                hdrEl.classList.remove('bg-rose-700');
                hdrEl.classList.add('bg-slate-900');
            }
            if (modal) {
                modal.classList.remove('hidden');
                setTimeout(() => inpEl && inpEl.focus(), 50);
            }
            window.safeIcons();
        };

        window.closePinLockModal = () => {
            const modal = document.getElementById('pinLockModal');
            const okEl = document.getElementById('pinLockSuccessOverlay');
            if (okEl) okEl.classList.add('hidden');
            if (modal) modal.classList.add('hidden');
            pendingPinCallback = null;
        };

        window.verifyDynamicPin = (e) => {
            if (e && typeof e.preventDefault === 'function') e.preventDefault();
            const inpEl = document.getElementById('pinLockInput');
            const errEl = document.getElementById('pinLockError');
            const cardEl = document.getElementById('pinLockCard');
            const hdrEl = document.getElementById('pinLockHeader');
            const okEl = document.getElementById('pinLockSuccessOverlay');
            const entered = (inpEl?.value || '').trim();
            const expected = window.getDynamicPassword();

            if (entered === expected) {
                const cb = pendingPinCallback;
                if (errEl) errEl.classList.add('hidden');
                if (okEl) okEl.classList.remove('hidden');
                setTimeout(() => {
                    window.closePinLockModal();
                    if (typeof cb === 'function') cb();
                }, 650);
            } else {
                if (errEl) errEl.classList.remove('hidden');
                if (cardEl) {
                    cardEl.classList.remove('nk-pin-shake');
                    void cardEl.offsetWidth; // trigger reflow for repeat shakes
                    cardEl.classList.add('nk-pin-shake', 'ring-2', 'ring-rose-500');
                }
                if (hdrEl) {
                    hdrEl.classList.remove('bg-slate-900');
                    hdrEl.classList.add('bg-rose-700');
                }
                if (inpEl) {
                    inpEl.classList.add('border-rose-500', 'bg-rose-50');
                    inpEl.value = '';
                    inpEl.focus();
                }
                setTimeout(() => {
                    if (cardEl) cardEl.classList.remove('ring-2', 'ring-rose-500');
                    if (hdrEl) {
                        hdrEl.classList.remove('bg-rose-700');
                        hdrEl.classList.add('bg-slate-900');
                    }
                    if (inpEl) inpEl.classList.remove('border-rose-500', 'bg-rose-50');
                }, 700);
            }
        };



        // Local Date Helpers (IST-safe YYYY-MM-DD storage + DD/MM/YYYY display across full app)
        window.getLocalTodayYMD = () => {
            const d = new Date();
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        };

        window.formatDisplayDate = (dateStr, timestamp = null) => {
            if (typeof dateStr === 'string' && dateStr.trim()) {
                const s = dateStr.trim();
                const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
                if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
                const dmyMatch = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
                if (dmyMatch) return `${dmyMatch[1]}/${dmyMatch[2]}/${dmyMatch[3]}`;
                return s;
            }
            if (timestamp) {
                const d = new Date(Number(timestamp));
                if (!isNaN(d.getTime())) {
                    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
                }
            }
            return '';
        };

        // Shared Date Filter Helper (Used across Sales and Udhaar)
        window.getUdhaarCollectionsInRange = (filterType, customFrom, customTo) => {
            let cash = 0;
            let online = 0;
            let count = 0;
            (window.state.udhaar || []).forEach(u => {
                if (u.type !== 'Customer Receivable' || !Array.isArray(u.payments)) return;
                u.payments.forEach(p => {
                    const amt = Number(p.amount) || 0;
                    if (amt <= 0) return;
                    if (!window.matchesDateRange(p.dateStr, p.timestamp, filterType, customFrom, customTo)) return;
                    count++;
                    if (p.mode === 'Cash') cash += amt;
                    else online += amt;
                });
            });
            return { cash, online, total: cash + online, count };
        };

        window.matchesDateRange = (dateStr, timestamp, filterType, customFrom, customTo) => {
            if (!filterType || filterType === 'ALL') return true;

            const toLocalYMD = (d) => {
                const yr = d.getFullYear();
                const mo = String(d.getMonth() + 1).padStart(2, '0');
                const da = String(d.getDate()).padStart(2, '0');
                return `${yr}-${mo}-${da}`;
            };

            let recordYMD = '';
            if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
                recordYMD = dateStr.slice(0, 10);
            } else if (typeof dateStr === 'string' && /^\d{2}\/\d{2}\/\d{4}/.test(dateStr)) {
                recordYMD = `${dateStr.slice(6, 10)}-${dateStr.slice(3, 5)}-${dateStr.slice(0, 2)}`;
            } else if (timestamp) {
                const d = new Date(Number(timestamp));
                if (isNaN(d.getTime())) return false;
                recordYMD = toLocalYMD(d);
            } else {
                return false;
            }

            const now = new Date();
            const todayYMD = toLocalYMD(now);

            if (filterType === 'TODAY') {
                return recordYMD === todayYMD;
            }
            if (filterType === 'YESTERDAY') {
                const yest = new Date(now);
                yest.setDate(now.getDate() - 1);
                return recordYMD === toLocalYMD(yest);
            }
            if (filterType === 'LAST_7') {
                const sevenAgo = new Date(now);
                sevenAgo.setDate(now.getDate() - 6);
                const startYMD = toLocalYMD(sevenAgo);
                return recordYMD >= startYMD && recordYMD <= todayYMD;
            }
            if (filterType === 'THIS_MONTH') {
                const thisMonthPrefix = todayYMD.slice(0, 7);
                return recordYMD.startsWith(thisMonthPrefix);
            }
            if (filterType === 'LAST_MONTH') {
                const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                const lastMonthPrefix = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;
                return recordYMD.startsWith(lastMonthPrefix);
            }
            if (filterType === 'CUSTOM') {
                if (customFrom && recordYMD < customFrom) return false;
                if (customTo && recordYMD > customTo) return false;
                return true;
            }
            return true;
        };

window.state = {
            sales: [],
            udhaar: [],
            bin: [],
            cart: [],
            exchangeMode: false,
            exchangeRefSaleId: '',
            exchangeRefInvoiceNo: '',
            exchangeItems: [],
            editingSaleItems: [],
            posPaymentMode: 'Cash',
            isCloudConnected: false,
            totalCloudDocs: 0,
            shopName: 'NAWAB KURTA',
            shopSub: 'Shaheen Bagh, New Delhi • Ph: +91 98765 43210',
            shopGst: 'GSTIN: 07AABCN1234F1Z5',
            activeReceiptSale: null
        };

        window.loadLocalCache = () => {
            try {
                const raw = localStorage.getItem(LOCAL_CACHE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    window.state.sales = Array.isArray(parsed.sales) ? parsed.sales : [];
                    window.state.udhaar = Array.isArray(parsed.udhaar) ? parsed.udhaar : [];
                    window.state.bin = Array.isArray(parsed.bin) ? parsed.bin : [];
                    if (parsed.shopName !== undefined && parsed.shopName !== '') window.state.shopName = parsed.shopName;
                    if (parsed.shopSub !== undefined && parsed.shopSub !== '') window.state.shopSub = parsed.shopSub;
                    if (parsed.shopGst !== undefined) window.state.shopGst = parsed.shopGst;
                }
            } catch (e) {
                console.warn('Cache parse warning:', e);
            }
        }

        window.saveLocalCache = () => {
            try {
                localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify({
                    sales: window.state.sales,
                    udhaar: window.state.udhaar,
                    bin: window.state.bin,
                    shopName: window.state.shopName,
                    shopSub: window.state.shopSub,
                    shopGst: window.state.shopGst
                }));
            } catch (e) {}
        }

        window.escapeHTML = (str) => String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

        window.findLinkedSaleForUdhaar = (item) => {
            if (!item) return null;
            const sales = window.state.sales || [];
            if (item.saleId || item.linkedSaleId) {
                const byId = sales.find(s => s.id === item.saleId || s.id === item.linkedSaleId);
                if (byId) return byId;
            }
            const notes = String(item.notes || '');
            if (!notes) return null;
            return sales.find(s => {
                if (!s.invoiceNo) return false;
                const escInv = String(s.invoiceNo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const re = new RegExp(`(?:^|[^A-Za-z0-9/\\-])${escInv}(?:$|[^A-Za-z0-9/\\-])`);
                return re.test(notes);
            }) || null;
        };

        window.findLinkedUdhaarForSale = (sale) => {
            if (!sale) return [];
            const udhaar = window.state.udhaar || [];
            const escInv = sale.invoiceNo ? String(sale.invoiceNo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
            const re = escInv ? new RegExp(`(?:^|[^A-Za-z0-9/\\-])${escInv}(?:$|[^A-Za-z0-9/\\-])`) : null;
            return udhaar.filter(u =>
                u.saleId === sale.id ||
                u.linkedSaleId === sale.id ||
                (re && u.notes && re.test(String(u.notes)))
            );
        };

        // Check if invoice numbers collided across offline devices & warn non-blockingly
        function warnOnDuplicateInvoiceNumbers() {
            const seen = new Map();
            const dups = [];
            (window.state.sales || []).forEach(s => {
                const inv = String(s?.invoiceNo || '').trim();
                if (!inv) return;
                if (seen.has(inv) && seen.get(inv) !== s.id) dups.push(inv);
                else seen.set(inv, s.id);
            });
            if (dups.length > 0 && !window._nkDupWarnShown) {
                window._nkDupWarnShown = true;
                window.showToast(`Duplicate invoice # detected (${[...new Set(dups)].slice(0, 3).join(', ')}) — review Sales & Invoices`, 'warning');
            }
        }

        window.formatINR = (amount) => {
            const num = Number(amount) || 0;
            return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
        };

        window.formatPaymentLabel = (mode, cashAmt, onlineAmt, remAmt) => {
            if (mode === 'Split') {
                return `Split (Cash: ${window.formatINR(cashAmt || 0)} + Online: ${window.formatINR(onlineAmt || 0)})`;
            }
            if (mode === 'Advance') {
                const advTotal = (Number(cashAmt) || 0) + (Number(onlineAmt) || 0);
                const parts = [];
                if (Number(cashAmt) > 0) parts.push(`Cash: ${window.formatINR(cashAmt)}`);
                if (Number(onlineAmt) > 0) parts.push(`Online: ${window.formatINR(onlineAmt)}`);
                const partStr = parts.length > 0 ? ` [${parts.join(' + ')}]` : '';
                return `Advance: ${window.formatINR(advTotal)}${partStr} • Due: ${window.formatINR(remAmt || 0)}`;
            }
            return mode || 'Cash';
        };

        window.safeIcons = () => {
            if (window.lucide && typeof window.lucide.createIcons === 'function') {
                window.lucide.createIcons();
            }
        };

        window.showToast = (message, type = 'success') => {
            const container = document.getElementById('toast-container');
            if (!container) return;
            const toast = document.createElement('div');
            const bgClass = type === 'error' ? 'bg-rose-600 text-white' : type === 'warning' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-white';
            toast.className = `${bgClass} px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 pointer-events-auto transition-all duration-300`;
            const span = document.createElement('span');
            span.textContent = String(message ?? '');
            toast.appendChild(span);
            container.appendChild(toast);
            setTimeout(() => {
                toast.classList.add('opacity-0', 'translate-y-2');
                setTimeout(() => toast.remove(), 300);
            }, 2800);
        };

        // Custom In-App Confirmation Dialog
        let pendingConfirmCallback = null;
        window.openConfirmModal = (title, desc, onConfirm) => {
            document.getElementById('confirm-modal-title').textContent = title;
            document.getElementById('confirm-modal-desc').textContent = desc;
            pendingConfirmCallback = onConfirm;
            const btn = document.getElementById('confirm-modal-action-btn');
            btn.onclick = async () => {
                const cb = pendingConfirmCallback;
                window.closeConfirmModal();
                if (cb) await cb();
            };
            document.getElementById('confirm-modal').classList.remove('hidden');
            window.safeIcons();
        };

        window.closeConfirmModal = () => {
            document.getElementById('confirm-modal').classList.add('hidden');
            pendingConfirmCallback = null;
        };

        // Optimistic Local + Cloud Persistence Bridge
        const DOC_TYPE_MAP = {
            sales: 'sale',
            udhaar: 'udhaar'
        };

        window.saveDocument = async (stateKey, docObj) => {
            const docType = DOC_TYPE_MAP[stateKey] || stateKey;
            const payload = {
                ...docObj,
                docType,
                recordType: docType,
                updatedAt: new Date().toISOString()
            };

            const list = window.state[stateKey];
            if (!Array.isArray(list)) return;
            const idx = list.findIndex(item => item.id === payload.id);
            if (idx >= 0) list[idx] = payload;
            else list.unshift(payload);

            window.saveLocalCache();
            window.refreshAllViews();

            if (window.cloudWriteDoc) {
                await window.cloudWriteDoc(payload.id, payload);
            }
        };

        window.removeDocument = async (stateKey, id, permanent = false) => {
            const existing = (window.state[stateKey] || []).find(item => item.id === id);
            window.state[stateKey] = (window.state[stateKey] || []).filter(item => item.id !== id);

            if (!permanent && existing && ['sales', 'udhaar'].includes(stateKey)) {
                const binDoc = {
                    ...existing,
                    originalType: stateKey,
                    docType: 'bin',
                    recordType: 'bin',
                    deletedAt: Date.now(),
                    updatedAt: new Date().toISOString()
                };
                window.state.bin = [binDoc, ...(window.state.bin || []).filter(b => b.id !== id)];
                window.saveLocalCache();
                window.refreshAllViews();
                if (window.cloudWriteDoc) {
                    await window.cloudWriteDoc(binDoc.id, binDoc);
                }
                return;
            }

            window.saveLocalCache();
            window.refreshAllViews();

            if (window.cloudRemoveDoc) {
                await window.cloudRemoveDoc(id);
            }
        };

        // Recycle Bin Engine (30-Day Auto-Delete + Restore + Permanent Delete)
        const BIN_RETENTION_DAYS = 30;
        const BIN_RETENTION_MS = BIN_RETENTION_DAYS * 24 * 60 * 60 * 1000;
        let currentBinFilter = 'ALL';

        window.purgeExpiredBinItems = async () => {
            if (!Array.isArray(window.state.bin) || window.state.bin.length === 0) return;
            const now = Date.now();
            const expired = window.state.bin.filter(item => {
                const delTs = Number(item.deletedAt) || 0;
                return delTs > 0 && (now - delTs) >= BIN_RETENTION_MS;
            });
            if (expired.length === 0) return;

            const expiredIds = new Set(expired.map(i => i.id));
            window.state.bin = window.state.bin.filter(i => !expiredIds.has(i.id));
            window.saveLocalCache();
            for (const item of expired) {
                if (window.cloudRemoveDoc) {
                    try { await window.cloudRemoveDoc(item.id); } catch (e) {}
                }
            }
            window.updateBinBadges();
        };

        window.updateBinBadges = () => {
            const count = Array.isArray(window.state.bin) ? window.state.bin.length : 0;
            const sbBin = document.getElementById('sidebar-bin-badge');
            const hdrBin = document.getElementById('header-bin-badge');
            if (sbBin) {
                sbBin.textContent = count;
                sbBin.classList.toggle('hidden', count === 0);
            }
            if (hdrBin) {
                hdrBin.textContent = count;
                hdrBin.classList.toggle('hidden', count === 0);
            }
        };

        window.openBinModal = async () => {
            await window.purgeExpiredBinItems();
            window.renderBinList();
            document.getElementById('bin-modal')?.classList.remove('hidden');
            window.safeIcons();
        };

        window.closeBinModal = () => {
            document.getElementById('bin-modal')?.classList.add('hidden');
        };

        window.setBinFilter = (filter) => {
            currentBinFilter = filter;
            document.querySelectorAll('.bin-tab-btn').forEach(btn => {
                btn.className = 'bin-tab-btn px-3 py-1.5 rounded-lg font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition';
            });
            const active = document.getElementById('bin-tab-' + filter);
            if (active) {
                active.className = 'bin-tab-btn px-3 py-1.5 rounded-lg font-bold bg-slate-900 text-white transition';
            }
            window.renderBinList();
        };

        window.renderBinList = () => {
            const container = document.getElementById('bin-items-list');
            const summaryEl = document.getElementById('bin-count-summary');
            if (!container) return;

            const allBin = Array.isArray(window.state.bin) ? window.state.bin : [];
            const filtered = currentBinFilter === 'ALL'
                ? allBin
                : allBin.filter(i => i.originalType === currentBinFilter);

            if (summaryEl) {
                summaryEl.textContent = `${filtered.length} of ${allBin.length} deleted item(s) • Auto-deletes after 30 days`;
            }

            if (filtered.length === 0) {
                container.innerHTML = `<div class="py-12 text-center text-slate-400 text-xs">Recycle Bin is empty. Deleted bills &amp; Udhaar appear here for 30 days.</div>`;
                return;
            }

            const now = Date.now();
            container.innerHTML = filtered.map(item => {
                const origType = item.originalType || 'sales';
                const badgeMap = {
                    sales: { label: 'Bill / Invoice', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
                    udhaar: { label: 'Udhaar', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                };
                const badge = badgeMap[origType] || badgeMap.sales;

                const title = origType === 'sales'
                    ? `${item.invoiceNo || 'Invoice'} — ${item.customerName || 'Walk-in'}`
                    : `${item.partyName || 'Party'} (${item.type || 'Udhaar'})`;

                const amount = origType === 'sales' ? (item.grandTotal || 0) : (item.amount || 0);
                const delTs = Number(item.deletedAt) || now;
                const daysLeft = Math.max(0, Math.ceil((BIN_RETENTION_MS - (now - delTs)) / (24 * 60 * 60 * 1000)));
                const delDateStr = window.formatDisplayDate('', delTs);
                const origDateStr = window.formatDisplayDate(item.dateStr, item.timestamp);

                return `
                    <div class="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="min-w-0 flex-1 space-y-1">
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}">${badge.label}</span>
                                <span class="text-xs font-bold text-slate-900 truncate">${window.escapeHTML(title)}</span>
                            </div>
                            <div class="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                <span class="font-bold text-slate-800">${window.formatINR(amount)}</span>
                                ${origDateStr ? `<span>Date: ${origDateStr}</span>` : ''}
                                <span>Deleted: ${delDateStr}</span>
                                <span class="text-rose-600 font-semibold">${daysLeft === 0 ? 'Deletes today' : daysLeft + ' days left'}</span>
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 flex-shrink-0">
                            <button type="button" data-id="${window.escapeHTML(item.id)}" onclick="window.restoreFromBin(this.dataset.id)" class="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition">
                                Restore
                            </button>
                            <button type="button" data-id="${window.escapeHTML(item.id)}" onclick="window.permanentDeleteFromBin(this.dataset.id)" class="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold transition">
                                Delete Forever
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        };

        window.restoreFromBin = async (id) => {
            const item = (window.state.bin || []).find(b => b.id === id);
            if (!item) return;
            const targetKey = item.originalType || 'sales';
            if (!Array.isArray(window.state[targetKey])) {
                window.showToast('This archived item type is no longer supported — you can delete it permanently.', 'warning');
                return;
            }
            window.state.bin = window.state.bin.filter(b => b.id !== id);

            const restored = { ...item };
            delete restored.deletedAt;
            delete restored.originalType;
            await window.saveDocument(targetKey, restored);
            window.renderBinList();
            window.showToast('Restored from Recycle Bin!');
        };

        window.permanentDeleteFromBin = (id) => {
            window.openConfirmModal(
                'Delete Permanently?',
                'This item will be permanently erased from both local storage and Firebase Cloud. This cannot be undone.',
                async () => {
                    window.state.bin = (window.state.bin || []).filter(b => b.id !== id);
                    window.saveLocalCache();
                    window.updateBinBadges();
                    window.renderBinList();
                    if (window.cloudRemoveDoc) {
                        await window.cloudRemoveDoc(id);
                    }
                    window.showToast('Permanently deleted!');
                }
            );
        };

        window.confirmEmptyBin = () => {
            if (!window.state.bin || window.state.bin.length === 0) {
                window.showToast('Recycle Bin is already empty', 'warning');
                return;
            }
            window.openConfirmModal(
                'Empty Recycle Bin?',
                `Permanently delete all ${window.state.bin.length} item(s) in the Recycle Bin? This cannot be undone.`,
                async () => {
                    const toErase = [...window.state.bin];
                    window.state.bin = [];
                    window.saveLocalCache();
                    window.updateBinBadges();
                    window.renderBinList();
                    for (const it of toErase) {
                        if (window.cloudRemoveDoc) {
                            await window.cloudRemoveDoc(it.id);
                        }
                    }
                    window.showToast('Recycle Bin emptied!');
                }
            );
        };



        window.applyBrandingToDOM = (forcePopulateInputs = false) => {
            const { shopName, shopSub, shopGst } = window.state;
            const titleEl = document.getElementById('rcpt-shop-title');
            const subEl = document.getElementById('rcpt-shop-sub');
            const gstEl = document.getElementById('rcpt-shop-gst');
            const sidebarEl = document.getElementById('sidebar-shop-name');

            if (titleEl) titleEl.textContent = shopName;
            if (subEl) subEl.textContent = shopSub;
            if (gstEl) {
                gstEl.textContent = shopGst || '';
                gstEl.classList.toggle('hidden', !shopGst);
            }
            if (sidebarEl) sidebarEl.textContent = shopName.split(' ').slice(0, 2).join(' ');

            if (forcePopulateInputs) {
                const nameInp = document.getElementById('shopNameInput');
                const subInp = document.getElementById('shopSubInput');
                const gstInp = document.getElementById('shopGstInput');

                if (nameInp && document.activeElement !== nameInp) nameInp.value = shopName;
                if (subInp && document.activeElement !== subInp) subInp.value = shopSub;
                if (gstInp && document.activeElement !== gstInp) gstInp.value = shopGst;
            }
        };

        window.updateGlobalSidebarBadges = () => {
            if (typeof window.updateBinBadges === 'function') window.updateBinBadges();
            const { udhaar } = window.state;
            const pendingUdhaar = (udhaar || [])
                .filter(u => u.status === 'Pending' && u.type === 'Customer Receivable')
                .reduce((sum, u) => sum + (Number(u.amount) || 0), 0);

            const sbUdh = document.getElementById('sidebar-udhaar-badge');
            if (sbUdh) {
                if (pendingUdhaar > 0) sbUdh.classList.remove('hidden');
                else sbUdh.classList.add('hidden');
            }
        };

        window.refreshAllViews = () => {
            window.updateGlobalSidebarBadges();
            if (typeof window.onPageRefresh === 'function') {
                window.onPageRefresh();
            }
            window.safeIcons();
        };

// 6. Centralized Receipt / Invoice Viewer, Thermal Printer & WhatsApp Share
        const INVOICE_COUNTERS_KEY = 'nk_invoice_counters_v1';

        window.loadInvoiceCounters = () => {
            try {
                const raw = localStorage.getItem(INVOICE_COUNTERS_KEY);
                return raw ? JSON.parse(raw) : {};
            } catch (e) {
                return {};
            }
        };

        window.saveInvoiceCounter = (prefix, seq) => {
            try {
                const counters = window.loadInvoiceCounters();
                if (!counters[prefix] || seq > counters[prefix]) {
                    counters[prefix] = seq;
                    localStorage.setItem(INVOICE_COUNTERS_KEY, JSON.stringify(counters));
                }
            } catch (e) {}
        };

        // GST-Compliant Sequential Financial-Year Invoice Number Generator (e.g. NK/26-27/0001)
        window.getNextInvoiceNumber = (dateStr = '') => {
            let d = new Date();
            if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr.trim())) {
                const [y, m, day] = dateStr.trim().slice(0, 10).split('-').map(Number);
                if (y && m && day) d = new Date(y, m - 1, day);
            }
            const year = d.getFullYear();
            const month = d.getMonth() + 1; // 1-12
            const fyStart = month >= 4 ? year : year - 1;
            const fyEnd = fyStart + 1;
            const fyLabel = `${String(fyStart).slice(-2)}-${String(fyEnd).slice(-2)}`;
            const prefix = `NK/${fyLabel}/`;

            const counters = window.loadInvoiceCounters();
            let maxSeq = Number(counters[prefix]) || 0;
            const allSales = [
                ...(Array.isArray(window.state.sales) ? window.state.sales : []),
                ...(Array.isArray(window.state.bin) ? window.state.bin.filter(b => b.originalType === 'sales') : [])
            ];

            allSales.forEach(s => {
                const inv = String(s?.invoiceNo || '').trim();
                if (inv.startsWith(prefix)) {
                    const seq = parseInt(inv.slice(prefix.length), 10);
                    if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
                }
            });

            const nextSeq = maxSeq + 1;
            window.saveInvoiceCounter(prefix, nextSeq);
            return `${prefix}${String(nextSeq).padStart(4, '0')}`;
        };

        window.formatINR2 = (amount) => {
            const num = Number(amount) || 0;
            return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        };

        // Automatic Per-Item GST (5% <= ₹2,500 pre-tax / 18% > ₹2,500 pre-tax, inclusive) with Proportional Discount Split
        window.computeGstBreakdown = (sale) => {
            let items = [];
            try { items = typeof sale.items === 'string' ? JSON.parse(sale.items) : (sale.items || []); } catch (e) {}
            const subtotal = Number(sale.subtotal) || items.reduce((s, i) => s + ((Number(i.price) || 0) * (Number(i.qty) || 1)), 0);
            const discountAmount = Math.min(subtotal, Math.max(0, Number(sale.discountAmount) || 0));
            const discRatio = subtotal > 0 ? (discountAmount / subtotal) : 0;

            let totalTaxable = 0;
            let totalGst = 0;
            let cgst5 = 0, sgst5 = 0, cgst18 = 0, sgst18 = 0;

            const enrichedItems = items.map(it => {
                const qty = Math.max(1, Number(it.qty) || 1);
                const price = Math.max(0, Number(it.price) || 0);
                const lineGross = price * qty;
                const lineDisc = lineGross * discRatio;
                const lineFinal = Math.max(0, lineGross - lineDisc);
                const unitFinal = lineFinal / qty;
                // Apparel GST rule: <= ₹2,500 pre-tax (₹2,625 incl. 5%) -> 5%, else 18%
                const gstRate = unitFinal <= 2625 ? 5 : 18;
                const taxable = lineFinal / (1 + gstRate / 100);
                const gst = lineFinal - taxable;

                totalTaxable += taxable;
                totalGst += gst;
                if (gstRate === 5) {
                    cgst5 += gst / 2;
                    sgst5 += gst / 2;
                } else {
                    cgst18 += gst / 2;
                    sgst18 += gst / 2;
                }

                return {
                    ...it,
                    qty,
                    price,
                    lineGross,
                    lineDisc,
                    lineFinal,
                    gstRate,
                    taxable,
                    gst
                };
            });

            const netPaidTotal = Math.max(0, subtotal - discountAmount);
            const roundedHalfGst = Math.round((totalGst / 2) * 100) / 100;
            const syncedTotalGst = Number((roundedHalfGst * 2).toFixed(2));
            const syncedTaxable = Number(Math.max(0, netPaidTotal - syncedTotalGst).toFixed(2));

            return {
                items: enrichedItems,
                totalTaxable: syncedTaxable,
                totalGst: syncedTotalGst,
                totalCgst: roundedHalfGst,
                totalSgst: roundedHalfGst,
                cgst5,
                sgst5,
                cgst18,
                sgst18
            };
        };

        window.viewInvoice = (saleId, fallbackSaleObj = null) => {
            const s = window.state.sales.find(item => item.id === saleId) || fallbackSaleObj;
            if (!s) return;
            window.state.activeReceiptSale = s;

            const gstData = window.computeGstBreakdown(s);
            const items = gstData.items;

            document.getElementById('rcpt-shop-title').textContent = window.state.shopName;
            document.getElementById('rcpt-shop-sub').textContent = window.state.shopSub;
            const gstEl = document.getElementById('rcpt-shop-gst');
            if (gstEl) {
                gstEl.textContent = window.state.shopGst || '';
                gstEl.classList.toggle('hidden', !window.state.shopGst);
            }
            document.getElementById('rcpt-invoice-no').textContent = s.invoiceNo;
            document.getElementById('rcpt-customer').textContent = s.customerName;
            document.getElementById('rcpt-phone').textContent = s.customerPhone || '';
            document.getElementById('rcpt-date').textContent = window.formatDisplayDate(s.dateStr, s.timestamp);
            const advPaidVal = s.advancePaid !== undefined ? Number(s.advancePaid) : ((Number(s.cashAmount) || 0) + (Number(s.onlineAmount) || 0));
            const remDueVal = s.remainingAmount !== undefined ? Number(s.remainingAmount) : (s.paymentMode === 'Advance' ? Math.max(0, (Number(s.grandTotal) || 0) - advPaidVal) : 0);
            const isPaymentVoucher = Boolean(s.isPaymentReceipt || s.isPaymentVoucher);
            const modalTitleEl = document.getElementById('rcpt-modal-title');
            if (modalTitleEl) {
                modalTitleEl.textContent = s.isPaymentVoucher ? 'Payment Voucher (Paid Out)' : s.isPaymentReceipt ? 'Payment Receipt (Udhaar Collected)' : 'Tax Invoice / Receipt';
            }
            document.getElementById('rcpt-mode').textContent = isPaymentVoucher
                ? `${s.isPaymentVoucher ? 'Paid Out via' : 'Received via'} ${s.paymentMode || 'Cash'}`
                : `Paid via ${window.formatPaymentLabel(s.paymentMode, s.cashAmount, s.onlineAmount, remDueVal)}`;

            document.getElementById('rcpt-items-body').innerHTML = items.map(it => `
                <tr>
                    <td class="py-1.5 font-medium text-slate-800">
                        ${window.escapeHTML(it.name)}
                        ${isPaymentVoucher ? '' : `<span class="block text-[10px] text-slate-400">GST ${it.gstRate}%${it.lineDisc > 0 ? ` • Net: ${window.formatINR(Math.round(it.lineFinal))}` : ''}</span>`}
                    </td>
                    <td class="py-1.5 text-center">${it.qty}</td>
                    <td class="py-1.5 text-right">${window.formatINR(it.price)}</td>
                    <td class="py-1.5 text-right font-semibold">${window.formatINR(it.price * it.qty)}</td>
                </tr>
            `).join('');

            document.getElementById('rcpt-subtotal').textContent = window.formatINR(s.subtotal);
            document.getElementById('rcpt-discount').textContent = `- ${window.formatINR(s.discountAmount || 0)}`;
            const exchRow = document.getElementById('rcpt-exchange-row');
            const exchCreditVal = Number(s.exchangeCredit) || 0;
            if (exchRow) {
                if (exchCreditVal > 0) {
                    exchRow.classList.remove('hidden');
                    const exchLbl = document.getElementById('rcpt-exchange-label');
                    if (exchLbl) exchLbl.textContent = s.exchangeRefInvoiceNo ? `Exchange Credit (${s.exchangeRefInvoiceNo})` : 'Exchange Credit';
                    const exchAmt = document.getElementById('rcpt-exchange-credit');
                    if (exchAmt) exchAmt.textContent = `- ${window.formatINR(exchCreditVal)}`;
                } else {
                    exchRow.classList.add('hidden');
                }
            }
            document.getElementById('rcpt-total').textContent = window.formatINR(s.grandTotal);

            const advRows = document.getElementById('rcpt-advance-rows');
            if (advRows) {
                if (s.paymentMode === 'Advance' || remDueVal > 0) {
                    advRows.classList.remove('hidden');
                    const pParts = [];
                    if (Number(s.cashAmount) > 0) pParts.push(`Cash: ${window.formatINR(s.cashAmount)}`);
                    if (Number(s.onlineAmount) > 0) pParts.push(`Online: ${window.formatINR(s.onlineAmount)}`);
                    const pSub = pParts.length > 0 ? ` (${pParts.join(' + ')})` : '';
                    document.getElementById('rcpt-advance-paid').textContent = `${window.formatINR(advPaidVal)}${pSub}`;
                    document.getElementById('rcpt-balance-due').textContent = window.formatINR(remDueVal);
                } else {
                    advRows.classList.add('hidden');
                }
            }

            const gstBox = document.getElementById('rcpt-gst-box');
            if (gstBox) {
                if (!isPaymentVoucher && gstData.totalGst > 0) {
                    gstBox.classList.remove('hidden');
                    document.getElementById('rcpt-taxable-val').textContent = window.formatINR2(gstData.totalTaxable);
                    document.getElementById('rcpt-cgst-val').textContent = window.formatINR2(gstData.totalCgst);
                    document.getElementById('rcpt-sgst-val').textContent = window.formatINR2(gstData.totalSgst);
                    document.getElementById('rcpt-total-gst').textContent = window.formatINR2(gstData.totalGst);
                } else {
                    gstBox.classList.add('hidden');
                }
            }

            const savedRcptSize = localStorage.getItem('nk_rcpt_print_size');
            const rcptSizeSel = document.getElementById('rcpt-print-size');
            if (savedRcptSize && rcptSizeSel && Array.from(rcptSizeSel.options).some(o => o.value === savedRcptSize)) {
                rcptSizeSel.value = savedRcptSize;
            }
            document.getElementById('receipt-modal').classList.remove('hidden');
            window.safeIcons();
        };

        window.printFormattedReceipt = () => {
            const s = window.state.activeReceiptSale;
            if (!s) {
                window.print();
                return;
            }
            const sizeMode = document.getElementById('rcpt-print-size')?.value || '58mm';
            const gstData = window.computeGstBreakdown(s);
            const items = gstData.items;

            const advPaidVal = s.advancePaid !== undefined ? Number(s.advancePaid) : ((Number(s.cashAmount) || 0) + (Number(s.onlineAmount) || 0));
            const remDueVal = s.remainingAmount !== undefined ? Number(s.remainingAmount) : (s.paymentMode === 'Advance' ? Math.max(0, (Number(s.grandTotal) || 0) - advPaidVal) : 0);
            const hasAdvance = (s.paymentMode === 'Advance' || remDueVal > 0);
            const payLabel = window.formatPaymentLabel(s.paymentMode, s.cashAmount, s.onlineAmount, remDueVal);

            const isPaymentVoucher = Boolean(s.isPaymentReceipt || s.isPaymentVoucher);
            const esc = (v) => window.escapeHTML(v);
            const itemsRowsHtml = items.map(it => `
                <tr>
                    <td class="col-item">${esc(it.name)} ${isPaymentVoucher ? '' : `<span style="font-size:0.82em;opacity:0.8;">(${it.gstRate}% GST)</span>`}</td>
                    <td class="col-qty">${it.qty}</td>
                    <td class="col-rate">${window.formatINR(it.price)}</td>
                    <td class="col-amt">${window.formatINR(it.price * it.qty)}</td>
                </tr>
            `).join('');

            const cssByMode = {
                '58mm': `
                    @page { size: 58mm auto; margin: 0; }
                    html, body { margin: 0; padding: 0; width: 54mm; font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; font-size: 8.5pt; line-height: 1.25; }
                    .wrap { width: 52mm; padding: 2mm 1.5mm; box-sizing: border-box; }
                    .title { font-size: 11pt; font-weight: 900; margin: 0; letter-spacing: 0.3px; }
                    .sub { font-size: 7pt; margin: 1px 0; }
                    .inv-badge { display: inline-block; margin-top: 3px; font-family: monospace; font-size: 8pt; font-weight: 800; border: 1px solid #000; padding: 1px 5px; }
                    .sep { border-top: 1px dashed #000; margin: 5px 0; }
                    .meta { font-size: 7.5pt; }
                    .meta-row { display: flex; justify-content: space-between; gap: 4px; }
                    table { width: 100%; border-collapse: collapse; font-size: 7.5pt; margin: 3px 0; }
                    th { border-bottom: 1px solid #000; padding: 2px 0; font-weight: 800; text-transform: uppercase; font-size: 7pt; }
                    td { padding: 2.5px 0; vertical-align: top; }
                    .col-item { text-align: left; padding-right: 3px; word-break: break-word; }
                    .col-qty { text-align: center; white-space: nowrap; width: 14%; }
                    .col-rate { text-align: right; white-space: nowrap; width: 22%; }
                    .col-amt { text-align: right; font-weight: 700; white-space: nowrap; width: 24%; }
                    .tot-row { display: flex; justify-content: space-between; font-size: 8pt; margin: 2px 0; }
                    .grand { font-size: 10.5pt; font-weight: 900; border-top: 1px solid #000; padding-top: 3px; margin-top: 3px; }
                    .foot { text-align: center; font-size: 7pt; margin-top: 6px; }
                `,
                '80mm': `
                    @page { size: 80mm auto; margin: 0; }
                    html, body { margin: 0; padding: 0; width: 76mm; font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; font-size: 9.5pt; line-height: 1.3; }
                    .wrap { width: 74mm; padding: 3mm 2.5mm; box-sizing: border-box; }
                    .title { font-size: 13pt; font-weight: 900; margin: 0; }
                    .sub { font-size: 8pt; margin: 2px 0; }
                    .inv-badge { display: inline-block; margin-top: 4px; font-family: monospace; font-size: 9pt; font-weight: 800; border: 1px solid #000; padding: 2px 6px; }
                    .sep { border-top: 1px dashed #000; margin: 6px 0; }
                    .meta { font-size: 8.5pt; }
                    .meta-row { display: flex; justify-content: space-between; gap: 6px; }
                    table { width: 100%; border-collapse: collapse; font-size: 8.5pt; margin: 4px 0; }
                    th { border-bottom: 1px solid #000; padding: 3px 0; font-weight: 800; text-transform: uppercase; font-size: 8pt; }
                    td { padding: 3px 0; vertical-align: top; }
                    .col-item { text-align: left; padding-right: 4px; }
                    .col-qty { text-align: center; width: 12%; }
                    .col-rate { text-align: right; width: 22%; }
                    .col-amt { text-align: right; font-weight: 700; width: 24%; }
                    .tot-row { display: flex; justify-content: space-between; font-size: 9pt; margin: 2.5px 0; }
                    .grand { font-size: 12pt; font-weight: 900; border-top: 1px solid #000; padding-top: 4px; margin-top: 4px; }
                    .foot { text-align: center; font-size: 8pt; margin-top: 8px; }
                `,
                'A5': `
                    @page { size: A5; margin: 10mm; }
                    html, body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; font-size: 10pt; line-height: 1.4; }
                    .wrap { width: 100%; }
                    .title { font-size: 16pt; font-weight: 800; margin: 0; }
                    .sub { font-size: 9pt; color: #475569; margin: 2px 0; }
                    .inv-badge { display: inline-block; margin-top: 6px; font-family: monospace; font-size: 10pt; font-weight: 700; background: #f1f5f9; padding: 2px 8px; border-radius: 4px; }
                    .sep { border-top: 1px dashed #cbd5e1; margin: 10px 0; }
                    .meta { font-size: 9.5pt; }
                    .meta-row { display: flex; justify-content: space-between; }
                    table { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin: 8px 0; }
                    th { border-bottom: 1.5px solid #cbd5e1; padding: 5px 0; font-weight: 700; text-transform: uppercase; font-size: 8.5pt; color: #64748b; }
                    td { padding: 5px 0; border-bottom: 1px solid #f1f5f9; }
                    .col-item { text-align: left; }
                    .col-qty { text-align: center; }
                    .col-rate { text-align: right; }
                    .col-amt { text-align: right; font-weight: 700; }
                    .tot-row { display: flex; justify-content: space-between; font-size: 10pt; margin: 3px 0; }
                    .grand { font-size: 13pt; font-weight: 800; border-top: 1.5px solid #0f172a; padding-top: 6px; margin-top: 6px; }
                    .foot { text-align: center; font-size: 9pt; color: #64748b; margin-top: 14px; }
                `,
                'A4': `
                    @page { size: A4; margin: 14mm; }
                    html, body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; font-size: 11pt; line-height: 1.45; }
                    .wrap { max-width: 180mm; margin: 0 auto; }
                    .title { font-size: 20pt; font-weight: 800; margin: 0; }
                    .sub { font-size: 10pt; color: #475569; margin: 2px 0; }
                    .inv-badge { display: inline-block; margin-top: 8px; font-family: monospace; font-size: 11pt; font-weight: 700; background: #f1f5f9; padding: 3px 10px; border-radius: 4px; }
                    .sep { border-top: 1px dashed #cbd5e1; margin: 14px 0; }
                    .meta { font-size: 10.5pt; }
                    .meta-row { display: flex; justify-content: space-between; }
                    table { width: 100%; border-collapse: collapse; font-size: 10.5pt; margin: 10px 0; }
                    th { border-bottom: 2px solid #cbd5e1; padding: 6px 0; font-weight: 700; text-transform: uppercase; font-size: 9.5pt; color: #64748b; }
                    td { padding: 7px 0; border-bottom: 1px solid #f1f5f9; }
                    .col-item { text-align: left; }
                    .col-qty { text-align: center; }
                    .col-rate { text-align: right; }
                    .col-amt { text-align: right; font-weight: 700; }
                    .tot-row { display: flex; justify-content: space-between; font-size: 11pt; margin: 4px 0; }
                    .grand { font-size: 15pt; font-weight: 800; border-top: 2px solid #0f172a; padding-top: 8px; margin-top: 8px; }
                    .foot { text-align: center; font-size: 10pt; color: #64748b; margin-top: 18px; }
                `
            };

            const printWin = window.open('', '_blank');
            if (!printWin) {
                window.showToast('Pop-up blocked! Please allow pop-ups to print receipt.', 'error');
                return;
            }

            printWin.document.write(`<!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <title>Receipt ${esc(s.invoiceNo)} (${sizeMode})</title>
                    <style>${cssByMode[sizeMode] || cssByMode['58mm']}</style>
                </head>
                <body>
                    <div class="wrap">
                        <div style="text-align:center;">
                            <h2 class="title">${esc(window.state.shopName)}</h2>
                            <div class="sub">${esc(window.state.shopSub)}</div>
                            ${window.state.shopGst ? `<div class="sub">${esc(window.state.shopGst)}</div>` : ''}
                            <div class="inv-badge">${esc(s.invoiceNo)}</div>
                        </div>
                        <div class="sep"></div>
                        <div class="meta">
                            <div class="meta-row"><span><strong>To:</strong> ${esc(s.customerName)}</span><span><strong>Date:</strong> ${esc(window.formatDisplayDate(s.dateStr, s.timestamp))}</span></div>
                            ${s.customerPhone ? `<div class="meta-row"><span>Ph: ${esc(s.customerPhone)}</span></div>` : ''}
                            <div class="meta-row"><span><strong>Pay:</strong> ${esc(payLabel)}</span></div>
                        </div>
                        <div class="sep"></div>
                        <table>
                            <thead>
                                <tr>
                                    <th class="col-item">Item</th>
                                    <th class="col-qty">Qty</th>
                                    <th class="col-rate">Rate</th>
                                    <th class="col-amt">Amt</th>
                                </tr>
                            </thead>
                            <tbody>${itemsRowsHtml}</tbody>
                        </table>
                        <div class="sep"></div>
                        <div class="tot-row"><span>Subtotal</span><span>${window.formatINR(s.subtotal)}</span></div>
                        ${Number(s.discountAmount) > 0 ? `<div class="tot-row"><span>Discount</span><span>- ${window.formatINR(s.discountAmount)}</span></div>` : ''}
                        ${Number(s.exchangeCredit) > 0 ? `<div class="tot-row" style="font-weight:700;"><span>Exchange Credit${s.exchangeRefInvoiceNo ? ' (' + esc(s.exchangeRefInvoiceNo) + ')' : ''}</span><span>- ${window.formatINR(s.exchangeCredit)}</span></div>` : ''}
                        <div class="tot-row grand"><span>${Number(s.exchangeCredit) > 0 ? 'NET PAYABLE' : 'GRAND TOTAL'}</span><span>${window.formatINR(s.grandTotal)}</span></div>
                        ${Number(s.exchangeBalanceDue) > 0 ? `<div class="tot-row" style="font-weight:800;"><span>Balance / Store Credit</span><span>${window.formatINR(s.exchangeBalanceDue)}</span></div>` : ''}
                        ${hasAdvance ? `
                            <div class="sep"></div>
                            <div class="tot-row"><span>Advance Paid</span><span>${window.formatINR(advPaidVal)}</span></div>
                            <div class="tot-row" style="font-weight:800;"><span>Balance Due</span><span>${window.formatINR(remDueVal)}</span></div>
                        ` : ''}
                        ${!isPaymentVoucher && gstData.totalGst > 0 ? `
                            <div class="sep"></div>
                            <div style="font-size:0.88em;font-weight:700;margin-bottom:2px;">GST Summary (Incl. in Total)</div>
                            <div class="tot-row"><span>Taxable Value</span><span>${window.formatINR2(gstData.totalTaxable)}</span></div>
                            <div class="tot-row"><span>CGST</span><span>${window.formatINR2(gstData.totalCgst)}</span></div>
                            <div class="tot-row"><span>SGST</span><span>${window.formatINR2(gstData.totalSgst)}</span></div>
                            <div class="tot-row" style="font-weight:700;"><span>Total GST</span><span>${window.formatINR2(gstData.totalGst)}</span></div>
                        ` : ''}
                        <div class="sep"></div>
                        <div class="foot">Thank you for shopping at ${esc(window.state.shopName)}!</div>
                    </div>
                    <script>
                        window.onload = function() {
                            setTimeout(function() { window.print(); }, 200);
                        };
                    <\/script>
                </body>
                </html>`);
            printWin.document.close();
        };

        window.closeReceiptModal = () => {
            document.getElementById('receipt-modal').classList.add('hidden');
        };

        window.shareReceiptWhatsApp = () => {
            const s = window.state.activeReceiptSale;
            if (!s) return;
            let items = [];
            try { items = typeof s.items === 'string' ? JSON.parse(s.items) : (s.items || []); } catch(e) {}
            const itemLines = items.map(i => `• ${i.name} (x${i.qty}) - ₹${Number(i.price) * Number(i.qty)}`).join('\n');
            const advPaidW = s.advancePaid !== undefined ? Number(s.advancePaid) : ((Number(s.cashAmount) || 0) + (Number(s.onlineAmount) || 0));
            const remDueW = s.remainingAmount !== undefined ? Number(s.remainingAmount) : (s.paymentMode === 'Advance' ? Math.max(0, (Number(s.grandTotal) || 0) - advPaidW) : 0);
            const discVal = Number(s.discountAmount) || 0;
            const exchCredit = Number(s.exchangeCredit) || 0;
            const isPayReceipt = Boolean(s.isPaymentReceipt || s.isPaymentVoucher);

            const parts = [
                `*${window.state.shopName}*`,
                `${isPayReceipt ? (s.isPaymentVoucher ? 'Payment Voucher' : 'Payment Receipt') : 'Invoice'}: ${s.invoiceNo}`,
                `Date: ${window.formatDisplayDate(s.dateStr, s.timestamp)}`,
                `${s.isPaymentVoucher ? 'Paid To' : 'Customer'}: ${s.customerName}`,
                `----------------`,
                itemLines,
                `----------------`
            ];
            if (discVal > 0 || exchCredit > 0) {
                parts.push(`Subtotal: ₹${s.subtotal}`);
            }
            if (discVal > 0) {
                parts.push(`Discount: -₹${discVal}`);
            }
            if (exchCredit > 0) {
                parts.push(`*Less Exchange Credit${s.exchangeRefInvoiceNo ? ' (' + s.exchangeRefInvoiceNo + ')' : ''}: -₹${exchCredit}*`);
                if (Number(s.exchangeBalanceDue) > 0) {
                    parts.push(`*Balance / Store Credit: ₹${s.exchangeBalanceDue}*`);
                }
            }
            parts.push(`*${isPayReceipt ? 'Amount Paid' : 'Net Total'}: ₹${s.grandTotal}* (${isPayReceipt ? (s.paymentMode || 'Cash') : window.formatPaymentLabel(s.paymentMode, s.cashAmount, s.onlineAmount, remDueW)})`);
            if (!isPayReceipt && (s.paymentMode === 'Advance' || remDueW > 0)) {
                parts.push(`*Advance Paid: ₹${advPaidW}*`);
                parts.push(`*Remaining Balance Due: ₹${remDueW}*`);
            }
            parts.push(`Thank you for shopping with us!`);

            const encodedText = encodeURIComponent(parts.join('\n'));
            const digits = (s.customerPhone || '').replace(/\D/g, '');
            const url = digits.length >= 10 ? `https://wa.me/91${digits.slice(-10)}?text=${encodedText}` : `https://wa.me/?text=${encodedText}`;
            window.open(url, '_blank');
        };

// 7. Cloud Modal (Password Protected), Branding, Backup & Wipe Handlers
        window.openCloudModal = () => {
            window.requireCloudPin(() => {
                window.applyBrandingToDOM(true);
                document.getElementById('cloud-modal').classList.remove('hidden');
                window.safeIcons();
            });
        };

        window.closeCloudModal = () => {
            document.getElementById('cloud-modal').classList.add('hidden');
        };

        window.saveShopBranding = async (e) => {
            if (e && typeof e.preventDefault === 'function') e.preventDefault();
            const nameEl = document.getElementById('shopNameInput');
            const subEl = document.getElementById('shopSubInput');
            const gstEl = document.getElementById('shopGstInput');

            const name = (nameEl?.value || '').trim() || 'NAWAB KURTA';
            const sub = (subEl?.value || '').trim() || 'Shaheen Bagh, New Delhi • Ph: +91 98765 43210';
            const gst = (gstEl?.value || '').trim();

            window.state.shopName = name;
            window.state.shopSub = sub;
            window.state.shopGst = gst;
            window.saveLocalCache();
            window.applyBrandingToDOM(true);

            if (window.cloudWriteDoc) {
                await window.cloudWriteDoc('shop_settings', {
                    id: 'shop_settings',
                    docType: 'settings',
                    shopName: name,
                    shopSub: sub,
                    shopGst: gst,
                    updatedAt: new Date().toISOString()
                });
                window.showToast(`Shop profile saved & synced to /${window.getActiveCollectionName ? window.getActiveCollectionName() : 'nawab_kurta'}/shop_settings!`);
            } else {
                window.showToast('Shop profile saved locally!');
            }
        };

        window.confirmWipeAllData = () => {
            window.openConfirmModal(
                'Wipe All Shop Data & Start Fresh?',
                'This will permanently delete all sales invoices and Udhaar entries from both /nawab_kurta in Firebase Cloud and local storage.',
                async () => {
                    if (window.executeCloudAndLocalWipe) {
                        await window.executeCloudAndLocalWipe(true);
                    } else {
                        window.state.sales = [];
                        window.state.udhaar = [];
                        window.state.bin = [];
                        window.state.cart = [];
                        localStorage.removeItem(LOCAL_CACHE_KEY);
                        localStorage.setItem(LAST_WIPE_KEY, String(Date.now()));
                        localStorage.setItem(PENDING_WIPE_KEY, String(Date.now()));
                        window.refreshAllViews();
                        window.showToast('All local shop data wiped clean!');
                    }
                }
            );
        };

        window.exportBackupJSON = () => {
            const payload = {
                exportedAt: new Date().toISOString(),
                shopName: window.state.shopName,
                shopSub: window.state.shopSub,
                shopGst: window.state.shopGst,
                sales: window.state.sales,
                udhaar: window.state.udhaar,
                bin: window.state.bin
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `NawabKurta_CloudBackup_${window.getLocalTodayYMD()}.json`;
            a.click();
            URL.revokeObjectURL(url);
            window.showToast('Full JSON Backup downloaded!');
        };

        window.importBackupJSON = async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            try {
                const text = await file.text();
                const data = JSON.parse(text);
                const nowIso = new Date().toISOString();
                const batchItems = [];

                if (Array.isArray(data.sales)) {
                    const salesMap = new Map((window.state.sales || []).map(s => [String(s.id), s]));
                    for (const s of data.sales) {
                        if (!s || !s.id) continue;
                        const payload = { ...s, docType: 'sale', recordType: 'sale', updatedAt: s.updatedAt || nowIso };
                        salesMap.set(String(payload.id), payload);
                        batchItems.push({ id: payload.id, data: payload });
                    }
                    window.state.sales = Array.from(salesMap.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                }
                if (Array.isArray(data.udhaar)) {
                    const udhMap = new Map((window.state.udhaar || []).map(u => [String(u.id), u]));
                    for (const u of data.udhaar) {
                        if (!u || !u.id) continue;
                        const payload = { ...u, docType: 'udhaar', recordType: 'udhaar', updatedAt: u.updatedAt || nowIso };
                        udhMap.set(String(payload.id), payload);
                        batchItems.push({ id: payload.id, data: payload });
                    }
                    window.state.udhaar = Array.from(udhMap.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                }
                if (Array.isArray(data.bin) && data.bin.length > 0) {
                    const existingIds = new Set((window.state.bin || []).map(b => String(b.id)));
                    for (const b of data.bin) {
                        if (!b || !b.id) continue;
                        const binDoc = { ...b, docType: 'bin', recordType: 'bin', updatedAt: b.updatedAt || nowIso };
                        if (!existingIds.has(String(binDoc.id))) {
                            window.state.bin.push(binDoc);
                            existingIds.add(String(binDoc.id));
                        }
                        batchItems.push({ id: binDoc.id, data: binDoc });
                    }
                }
                if (data.shopName !== undefined || data.shopSub !== undefined || data.shopGst !== undefined) {
                    if (data.shopName !== undefined && data.shopName !== '') window.state.shopName = data.shopName;
                    if (data.shopSub !== undefined && data.shopSub !== '') window.state.shopSub = data.shopSub;
                    if (data.shopGst !== undefined) window.state.shopGst = data.shopGst;
                    window.applyBrandingToDOM(true);
                    batchItems.push({
                        id: 'shop_settings',
                        data: {
                            id: 'shop_settings',
                            docType: 'settings',
                            shopName: window.state.shopName,
                            shopSub: window.state.shopSub,
                            shopGst: window.state.shopGst,
                            updatedAt: nowIso
                        },
                        merge: true
                    });
                }

                window.saveLocalCache();
                window.refreshAllViews();
                if (db && batchItems.length > 0) {
                    await commitBatchRecords(batchItems);
                }
                window.showToast(`Backup restored (${batchItems.length} records) and synced to /nawab_kurta!`);
                window.closeCloudModal();
            } catch (err) {
                window.showToast('Failed to parse backup JSON file', 'error');
            } finally {
                if (event?.target) event.target.value = '';
            }
        };

// 3. Firebase Cloud Sync Engine (/nawab_kurta)
        const DEFAULT_FIREBASE_CONFIG = {
            apiKey: "AIzaSyCU9P4z-hBu7sho7tT55GkLBANsd2Ghs-w",
            authDomain: "pos-app-cf53e.firebaseapp.com",
            projectId: "pos-app-cf53e",
            storageBucket: "pos-app-cf53e.firebasestorage.app",
            messagingSenderId: "956442371301",
            appId: "1:956442371301:web:dc80cf534f0e2f81c3600c",
            measurementId: "G-7ZMK6Q919Q"
        };

        const PENDING_DELETES_KEY = 'nk_pending_cloud_deletes_v1';
        const LAST_WIPE_KEY = 'nk_last_wipe_ts_v1';
        const PENDING_WIPE_KEY = 'nk_pending_wipe_ts_v1';

        const activeCollectionName = 'nawab_kurta';
        const activeFirebaseConfig = { ...DEFAULT_FIREBASE_CONFIG };
        let db = null;
        let unsubscribeSnapshot = null;
        let snapshotSeq = 0;

        function getPendingDeletes() {
            try {
                const raw = localStorage.getItem(PENDING_DELETES_KEY);
                return raw ? new Set(JSON.parse(raw)) : new Set();
            } catch (e) {
                return new Set();
            }
        }

        function savePendingDeletes(setObj) {
            try {
                localStorage.setItem(PENDING_DELETES_KEY, JSON.stringify(Array.from(setObj)));
            } catch (e) {}
        }

        window.getActiveCollectionName = () => activeCollectionName;

        function updateSyncBadge(status, subText = '') {
            const badge = document.getElementById('sync-badge');
            const uidEl = document.getElementById('user-id-display');
            const headerPill = document.getElementById('header-cloud-pill');
            const headerDot = document.getElementById('header-cloud-dot');
            const headerText = document.getElementById('header-cloud-text');
            const modalStatus = document.getElementById('modal-cloud-status');
            const modalDocCounter = document.getElementById('modal-doc-counter');
            const modalUidText = document.getElementById('modal-uid-text');
            const modalHeaderTitle = document.getElementById('modal-header-title');
            const modalHeaderSub = document.getElementById('modal-header-sub');

            const count = window.state.totalCloudDocs || 0;
            const projId = activeFirebaseConfig.projectId || 'pos-app-cf53e';

            if (modalUidText) modalUidText.textContent = `/${activeCollectionName}/{document}`;
            if (modalHeaderTitle) modalHeaderTitle.textContent = `Firebase Cloud Sync (/${activeCollectionName})`;
            if (modalHeaderSub) modalHeaderSub.textContent = `Project: ${projId} • Collection: /${activeCollectionName}/{document}`;

            if (status === 'CONNECTED') {
                if (badge) {
                    badge.className = 'inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400';
                    badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span> /${activeCollectionName} (${count})`;
                }
                if (uidEl) uidEl.textContent = `Connected: /${activeCollectionName} (${projId}) • ${count} docs`;
                if (headerPill) headerPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer';
                if (headerDot) headerDot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-500';
                if (headerText) headerText.textContent = `Connected: /${activeCollectionName} (${projId})`;
                if (modalStatus) {
                    modalStatus.textContent = `Connected: /${activeCollectionName} (${projId})`;
                    modalStatus.className = 'text-xs font-bold text-emerald-700';
                }
                if (modalDocCounter) modalDocCounter.textContent = `${count} docs`;
            } else if (status === 'SYNCING') {
                if (headerPill) headerPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition cursor-pointer';
                if (headerDot) headerDot.className = 'w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse';
                if (headerText) headerText.textContent = subText || `Syncing /${activeCollectionName}...`;
            } else {
                if (badge) {
                    badge.className = 'inline-flex items-center gap-1.5 text-xs font-medium text-rose-400';
                    badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-rose-400"></span> Offline Mode`;
                }
                if (headerPill) headerPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition cursor-pointer';
                if (headerDot) headerDot.className = 'w-1.5 h-1.5 rounded-full bg-rose-500';
                if (headerText) headerText.textContent = subText ? `Sync Error (${subText.slice(0, 24)})` : 'Offline (Local Ready)';
                if (modalStatus) {
                    modalStatus.textContent = `Offline / Error: ${subText || 'Check Connection or Firestore Rules'}`;
                    modalStatus.className = 'text-xs font-bold text-rose-600';
                }
            }
        }

        // Write document to Firestore with explicit error notification & pending-delete cleanup
        window.cloudWriteDoc = async (docId, payload) => {
            const strId = String(docId);
            const pendingDeletes = getPendingDeletes();
            if (pendingDeletes.has(strId)) {
                pendingDeletes.delete(strId);
                savePendingDeletes(pendingDeletes);
            }
            if (!db || !fbFs) {
                window.showToast('Saved locally (Offline Mode — will auto-sync when online)', 'warning');
                return false;
            }
            try {
                await fbFs.setDoc(fbFs.doc(db, activeCollectionName, strId), payload);
                return true;
            } catch (err) {
                console.warn('Firestore write error:', err);
                updateSyncBadge('ERROR', err.code || err.message);
                window.showToast(`Cloud sync error (${err.code || 'check rules'}): Saved in local cache`, 'error');
                return false;
            }
        };

        // Remove document from Firestore with offline queue tracking & tombstone broadcast so deleted items never resurrect
        window.cloudRemoveDoc = async (docId) => {
            const strId = String(docId);
            const pendingDeletes = getPendingDeletes();
            pendingDeletes.add(strId);
            savePendingDeletes(pendingDeletes);

            if (!db || !fbFs) return false;
            try {
                await fbFs.deleteDoc(fbFs.doc(db, activeCollectionName, strId));
                // Broadcast tombstone so other devices with stale localStorage drop this ID instead of re-uploading it
                await fbFs.setDoc(fbFs.doc(db, activeCollectionName, 'sync_tombstones'), {
                    id: 'sync_tombstones',
                    docType: 'tombstones',
                    [strId]: Date.now()
                }, { merge: true }).catch(() => {});
                const updated = getPendingDeletes();
                updated.delete(strId);
                savePendingDeletes(updated);
                return true;
            } catch (err) {
                console.warn('Firestore delete error:', err);
                updateSyncBadge('ERROR', err.code || err.message);
                window.showToast(`Cloud delete error (${err.code || 'check rules'}): Queued for deletion`, 'error');
                return false;
            }
        };

        // Batch helper (commits up to 450 docs per Firestore writeBatch atomically)
        async function commitBatchRecords(recordsWithIds) {
            if (!db || !fbFs || recordsWithIds.length === 0) return 0;
            const CHUNK_SIZE = 450;
            let totalCommitted = 0;
            for (let i = 0; i < recordsWithIds.length; i += CHUNK_SIZE) {
                const chunk = recordsWithIds.slice(i, i + CHUNK_SIZE);
                const batch = fbFs.writeBatch(db);
                chunk.forEach(({ id, data, merge }) => {
                    const ref = fbFs.doc(db, activeCollectionName, String(id));
                    if (merge) batch.set(ref, data, { merge: true });
                    else batch.set(ref, data);
                });
                await batch.commit();
                totalCommitted += chunk.length;
            }
            return totalCommitted;
        }

        window.forcePushLocalToCloud = async () => {
            if (!db) {
                window.showToast('Firestore not connected yet', 'error');
                return;
            }
            try {
                const batchItems = [];
                window.state.sales.forEach(s => {
                    batchItems.push({ id: s.id, data: { ...s, docType: 'sale', recordType: 'sale' } });
                });
                window.state.udhaar.forEach(u => {
                    batchItems.push({ id: u.id, data: { ...u, docType: 'udhaar', recordType: 'udhaar' } });
                });
                (window.state.bin || []).forEach(b => {
                    batchItems.push({ id: b.id, data: { ...b, docType: 'bin', recordType: 'bin' } });
                });
                batchItems.push({
                    id: 'shop_settings',
                    data: {
                        id: 'shop_settings',
                        docType: 'settings',
                        shopName: window.state.shopName,
                        shopSub: window.state.shopSub,
                        shopGst: window.state.shopGst,
                        updatedAt: new Date().toISOString()
                    },
                    merge: true
                });

                const pushedCount = await commitBatchRecords(batchItems);
                window.showToast(`Atomically pushed ${pushedCount - 1} records + Shop Profile to /${activeCollectionName}!`);
            } catch (err) {
                updateSyncBadge('ERROR', err.code || err.message);
                window.showToast(`Push failed: ${err.message}`, 'error');
            }
        };

        window.pingCloudSync = async () => {
            if (!db || !fbFs) {
                window.showToast('Firestore not connected yet', 'error');
                return;
            }
            try {
                const nowIso = new Date().toISOString();
                await fbFs.setDoc(fbFs.doc(db, activeCollectionName, 'shop_settings'), {
                    id: 'shop_settings',
                    docType: 'settings',
                    shopName: window.state.shopName,
                    shopSub: window.state.shopSub,
                    shopGst: window.state.shopGst,
                    lastPingAt: nowIso,
                    updatedAt: nowIso
                }, { merge: true });
                const pingEl = document.getElementById('modal-last-ping');
                if (pingEl) pingEl.textContent = `Last Cloud Ping Verified: ${new Date(nowIso).toLocaleTimeString()}`;
                updateSyncBadge('CONNECTED');
                window.showToast(`Cloud Ping verified on /${activeCollectionName}!`);
            } catch (err) {
                updateSyncBadge('ERROR', err.code || err.message);
                window.showToast(`Ping Failed: ${err.message}`, 'error');
            }
        };

        async function flushCloudWipe(wipeTs) {
            const snap = await fbFs.getDocs(fbFs.collection(db, activeCollectionName));
            const docsToDelete = snap.docs.map(d => d.id).filter(id => id !== 'shop_settings');
            const CHUNK_SIZE = 450;
            for (let i = 0; i < docsToDelete.length; i += CHUNK_SIZE) {
                const batch = fbFs.writeBatch(db);
                docsToDelete.slice(i, i + CHUNK_SIZE).forEach(docId => {
                    batch.delete(fbFs.doc(db, activeCollectionName, docId));
                });
                await batch.commit();
            }
            await fbFs.setDoc(fbFs.doc(db, activeCollectionName, 'shop_settings'), {
                id: 'shop_settings',
                docType: 'settings',
                shopName: window.state.shopName,
                shopSub: window.state.shopSub,
                shopGst: window.state.shopGst,
                lastWipedAt: wipeTs,
                updatedAt: new Date(wipeTs).toISOString()
            }, { merge: true });
        }

        window.executeCloudAndLocalWipe = async (notify = true) => {
            const wipeTs = Date.now();
            window.state.sales = [];
            window.state.udhaar = [];
            window.state.bin = [];
            window.state.cart = [];
            localStorage.removeItem(LOCAL_CACHE_KEY);
            localStorage.removeItem(PENDING_DELETES_KEY);
            localStorage.removeItem(INVOICE_COUNTERS_KEY);
            localStorage.setItem(LAST_WIPE_KEY, String(wipeTs));
            localStorage.setItem(PENDING_WIPE_KEY, String(wipeTs));
            window.refreshAllViews();

            if (db && fbFs) {
                try {
                    await flushCloudWipe(wipeTs);
                    localStorage.removeItem(PENDING_WIPE_KEY);
                } catch (err) {
                    console.warn('Cloud wipe warning:', err);
                    window.showToast(`Cloud wipe queued for reconnect: ${err.message}`, 'warning');
                }
            } else {
                window.showToast('Wiped locally — will wipe Cloud when back online', 'warning');
            }
            if (notify) {
                window.closeCloudModal();
                if (db && fbFs && !localStorage.getItem(PENDING_WIPE_KEY)) {
                    window.showToast('All previous shop data wiped across all devices! Starting 100% fresh.');
                }
            }
        };

        // Smart Bi-Directional Merge Helper: Respects cross-collection moves (e.g. moved to/from Recycle Bin) & tombstones
        function mergeCloudAndLocalList(cloudList, localList, pendingDeletes, normalizeFn = null, docTypeTag = '', cloudWipedAt = 0, cloudDocById = null, cloudTombstones = null) {
            const mergedMap = new Map();
            const unsyncedToPush = [];

            const getRecordTime = (r) => {
                if (!r) return 0;
                if (r.updatedAt) {
                    const t = Date.parse(r.updatedAt);
                    if (!isNaN(t)) return t;
                }
                return Number(r.timestamp || r.createdAt || 0);
            };

            cloudList.forEach(cItem => {
                if (!cItem || !cItem.id) return;
                const strId = String(cItem.id);
                if (pendingDeletes.has(strId)) return;
                mergedMap.set(strId, normalizeFn ? normalizeFn(cItem) : cItem);
            });

            (localList || []).forEach(lItem => {
                if (!lItem || !lItem.id) return;
                const strId = String(lItem.id);
                if (pendingDeletes.has(strId)) return;

                const normLocal = normalizeFn ? normalizeFn(lItem) : lItem;
                const localTime = getRecordTime(normLocal);
                if (cloudWipedAt > 0 && localTime <= cloudWipedAt) return;

                if (!mergedMap.has(strId)) {
                    // Check if doc exists in Cloud under a DIFFERENT collection (e.g. moved to Bin or restored on another device)
                    if (cloudDocById && cloudDocById.has(strId)) {
                        const cloudOther = cloudDocById.get(strId);
                        if (getRecordTime(cloudOther) >= localTime) {
                            return; // Drop stale local copy — respect the newer move in Cloud!
                        }
                    }
                    // Check if doc was permanently deleted on another device (tombstone)
                    if (cloudTombstones && Number(cloudTombstones[strId]) >= localTime) {
                        return; // Drop permanently deleted record — never resurrect!
                    }
                    // Record genuinely exists in local cache only -> keep & auto-push
                    mergedMap.set(strId, normLocal);
                    unsyncedToPush.push({
                        id: strId,
                        data: docTypeTag ? { ...normLocal, docType: docTypeTag, recordType: docTypeTag } : normLocal
                    });
                } else {
                    const cItem = mergedMap.get(strId);
                    if (localTime > getRecordTime(cItem)) {
                        mergedMap.set(strId, normLocal);
                        unsyncedToPush.push({
                            id: strId,
                            data: docTypeTag ? { ...normLocal, docType: docTypeTag, recordType: docTypeTag } : normLocal
                        });
                    }
                }
            });

            const sortedList = Array.from(mergedMap.values()).sort((a, b) => (b.timestamp || b.createdAt || 0) - (a.timestamp || a.createdAt || 0));
            return { sortedList, unsyncedToPush };
        }

        async function bootFirebase() {
            try {
                if (!fbApp || !fbFs) {
                    updateSyncBadge('SYNCING', `Loading cloud SDK...`);
                    const [appMod, fsMod] = await Promise.all([
                        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"),
                        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js")
                    ]);
                    fbApp = appMod;
                    fbFs = fsMod;
                }

                if (unsubscribeSnapshot) {
                    unsubscribeSnapshot();
                    unsubscribeSnapshot = null;
                }

                updateSyncBadge('SYNCING', `Connecting to /${activeCollectionName}...`);

                let app;
                if (fbApp.getApps().length === 0) {
                    app = fbApp.initializeApp(activeFirebaseConfig);
                    db = fbFs.initializeFirestore(app, { experimentalForceLongPolling: true });
                } else {
                    app = fbApp.getApp();
                    if (!db) {
                        try {
                            db = fbFs.initializeFirestore(app, { experimentalForceLongPolling: true });
                        } catch (initErr) {
                            db = fbFs.getFirestore(app);
                        }
                    }
                }

                unsubscribeSnapshot = fbFs.onSnapshot(fbFs.collection(db, activeCollectionName), async (snap) => {
                    const mySeq = ++snapshotSeq;
                    window.state.isCloudConnected = true;
                    window.state.totalCloudDocs = snap.size;

                    // Flush any wipe executed while offline before merging
                    const pendingWipeTs = Number(localStorage.getItem(PENDING_WIPE_KEY)) || 0;
                    if (pendingWipeTs > 0) {
                        try {
                            await flushCloudWipe(pendingWipeTs);
                            localStorage.removeItem(PENDING_WIPE_KEY);
                            return; // Next snapshot will reflect the wiped collection
                        } catch (e) {}
                    }

                    const pendingDeletes = getPendingDeletes();

                    // Flush any queued offline deletes to Firestore first
                    if (pendingDeletes.size > 0) {
                        const newTombstones = {};
                        const nowTs = Date.now();
                        for (const delId of Array.from(pendingDeletes)) {
                            try {
                                await fbFs.deleteDoc(fbFs.doc(db, activeCollectionName, delId));
                                newTombstones[delId] = nowTs;
                                pendingDeletes.delete(delId);
                            } catch (e) {}
                        }
                        if (Object.keys(newTombstones).length > 0) {
                            await fbFs.setDoc(fbFs.doc(db, activeCollectionName, 'sync_tombstones'), {
                                id: 'sync_tombstones',
                                docType: 'tombstones',
                                ...newTombstones
                            }, { merge: true }).catch(() => {});
                        }
                        savePendingDeletes(pendingDeletes);
                    }

                    if (mySeq !== snapshotSeq) return; // Ignore stale snapshot superseded by a newer one

                    const cloudSales = [];
                    const cloudUdhaar = [];
                    const cloudBin = [];
                    const cloudDocById = new Map();
                    const cloudTombstones = {};
                    let cloudWipedAt = 0;

                    snap.docs.forEach(docSnap => {
                        const data = docSnap.data() || {};
                        const id = docSnap.id;
                        if (pendingDeletes.has(String(id))) return;

                        const type = data.docType || data.recordType || '';

                        if (id === 'shop_settings' || type === 'settings') {
                            if (data.shopName !== undefined && data.shopName !== '') window.state.shopName = data.shopName;
                            if (data.shopSub !== undefined && data.shopSub !== '') window.state.shopSub = data.shopSub;
                            if (data.shopGst !== undefined) window.state.shopGst = data.shopGst;
                            if (Number(data.lastWipedAt) > cloudWipedAt) {
                                cloudWipedAt = Number(data.lastWipedAt);
                            }
                            window.applyBrandingToDOM(false);
                            return;
                        }

                        if (id === 'sync_tombstones' || type === 'tombstones') {
                            Object.entries(data).forEach(([k, v]) => {
                                if (k !== 'id' && k !== 'docType' && !isNaN(Number(v))) {
                                    cloudTombstones[String(k)] = Number(v);
                                }
                            });
                            return;
                        }

                        const record = { id, ...data };
                        cloudDocById.set(String(id), record);
                        if (type === 'bin' || Boolean(data.deletedAt)) {
                            cloudBin.push(record);
                        } else if (type === 'sale' || id.startsWith('sale_')) {
                            cloudSales.push(record);
                        } else if (type === 'udhaar' || id.startsWith('udh_')) {
                            cloudUdhaar.push(record);
                        }
                    });

                    // If another device triggered a full wipe, clear this device's stale local cache before merging
                    const localWipedAt = Number(localStorage.getItem(LAST_WIPE_KEY)) || 0;
                    if (cloudWipedAt > localWipedAt) {
                        window.state.sales = [];
                        window.state.udhaar = [];
                        window.state.bin = [];
                        window.state.cart = [];
                        localStorage.removeItem(LOCAL_CACHE_KEY);
                        localStorage.removeItem(PENDING_DELETES_KEY);
                        localStorage.removeItem(INVOICE_COUNTERS_KEY);
                        localStorage.setItem(LAST_WIPE_KEY, String(cloudWipedAt));
                    }

                    // Smart merge across all collections + tombstones so deleted/restored/offline records stay accurate
                    const salesMerge = mergeCloudAndLocalList(cloudSales, window.state.sales, pendingDeletes, null, 'sale', cloudWipedAt, cloudDocById, cloudTombstones);
                    const udhMerge = mergeCloudAndLocalList(cloudUdhaar, window.state.udhaar, pendingDeletes, null, 'udhaar', cloudWipedAt, cloudDocById, cloudTombstones);
                    const binMerge = mergeCloudAndLocalList(cloudBin, window.state.bin, pendingDeletes, null, 'bin', cloudWipedAt, cloudDocById, cloudTombstones);

                    window.state.sales = salesMerge.sortedList;
                    window.state.udhaar = udhMerge.sortedList;
                    window.state.bin = binMerge.sortedList;
                    window.purgeExpiredBinItems();

                    window.saveLocalCache();

                    updateSyncBadge('CONNECTED');
                    window.refreshAllViews();
                    warnOnDuplicateInvoiceNumbers();

                    // Auto-push any unsynced local records discovered during the merge
                    const allUnsynced = [
                        ...salesMerge.unsyncedToPush,
                        ...udhMerge.unsyncedToPush,
                        ...binMerge.unsyncedToPush
                    ];
                    if (allUnsynced.length > 0) {
                        try {
                            await commitBatchRecords(allUnsynced);
                        } catch (pushErr) {
                            console.warn('Auto-sync of offline records warning:', pushErr);
                        }
                    }
                }, (err) => {
                    console.warn('Firestore listener error:', err);
                    updateSyncBadge('ERROR', err.code || err.message);
                });
            } catch (err) {
                console.warn('Firebase init error (continuing offline):', err);
                updateSyncBadge('ERROR', 'Offline / Local Mode');
            }
        }

        


// 4. Unified Boot Sequence
function bootApp() {
    injectSharedModals();
    const nowHdr = new Date();
    const weekdayStr = nowHdr.toLocaleDateString('en-IN', { weekday: 'long' });
    const dateEl = document.getElementById('current-date-display');
    if (dateEl) dateEl.textContent = `${weekdayStr}, ${window.formatDisplayDate(window.getLocalTodayYMD())}`;

    window.loadLocalCache();
    window.purgeExpiredBinItems();
    window.applyBrandingToDOM();
    if (typeof window.onPageInit === 'function') {
        window.onPageInit();
    }
    window.refreshAllViews();
    bootFirebase();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp);
} else {
    bootApp();
}
