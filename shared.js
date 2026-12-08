// ============================================================================
// Nawab Kurta — Shared Core Engine (Firebase Cloud Sync, Recycle Bin, Receipt & Modals)
// ============================================================================
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
        import { initializeFirestore, getFirestore, collection, doc, setDoc, deleteDoc, getDocs, onSnapshot, writeBatch } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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
            @keyframes nkFaceScanLine {
                0%, 100% { top: 8%; opacity: 0.35; }
                50% { top: 88%; opacity: 1; }
            }
            @keyframes nkFaceRingSpin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
            @keyframes nkFacePulse {
                0%, 100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.45); }
                50% { box-shadow: 0 0 0 12px rgba(99, 102, 241, 0); }
            }
            .nk-face-scan-line {
                position: absolute;
                left: 8%;
                right: 8%;
                height: 2.5px;
                background: linear-gradient(90deg, transparent, #34d399, #a5f3fc, #34d399, transparent);
                box-shadow: 0 0 12px #34d399;
                animation: nkFaceScanLine 1.8s ease-in-out infinite;
                pointer-events: none;
            }
            .nk-face-ring-spin {
                animation: nkFaceRingSpin 3.2s linear infinite;
            }
            .nk-face-pulse {
                animation: nkFacePulse 2s ease-in-out infinite;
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

                <!-- AI Face Recognition Management (Synced to /nawab_kurta/shop_settings) -->
                <div class="space-y-3 bg-indigo-50/50 p-4 rounded-xl border border-indigo-200/80">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <div class="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
                                <i data-lucide="scan-face" class="w-4 h-4"></i>
                            </div>
                            <div>
                                <h4 class="text-xs font-bold uppercase tracking-wider text-indigo-950">AI Face Recognition Lock</h4>
                                <p class="text-[11px] text-slate-500">Register authorized faces to unlock Settings alongside password</p>
                            </div>
                        </div>
                        <span id="face-reg-count-badge" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">0 faces</span>
                    </div>

                    <!-- Registered Faces List -->
                    <div id="registered-faces-list" class="space-y-1.5"></div>

                    <!-- Register New Face Controls -->
                    <div class="pt-2 border-t border-indigo-200/60 space-y-2.5">
                        <div class="flex flex-col sm:flex-row gap-2">
                            <input type="text" id="faceRegNameInput" autocomplete="off" placeholder="Person Name (e.g. Owner / Tasneen)" class="flex-1 px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                            <button type="button" id="faceRegStartBtn" onclick="window.toggleFaceRegCamera()" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm">
                                <i data-lucide="camera" class="w-3.5 h-3.5 text-emerald-400"></i>
                                <span>Camera</span>
                            </button>
                            <label class="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer">
                                <i data-lucide="image-plus" class="w-3.5 h-3.5"></i>
                                <span>Upload Photo</span>
                                <input type="file" id="faceRegPhotoInput" accept="image/*" onchange="window.registerFaceFromPhoto(event)" class="hidden">
                            </label>
                        </div>

                        <!-- Live Registration Camera Box -->
                        <div id="faceRegCamBox" class="hidden p-3.5 bg-slate-950 rounded-2xl border border-indigo-500/40 flex flex-col items-center gap-3">
                            <div class="relative w-44 h-44 rounded-full overflow-hidden border-2 border-indigo-400/80 nk-face-pulse bg-slate-900 flex items-center justify-center">
                                <video id="faceRegVideo" autoplay muted playsinline class="w-full h-full object-cover scale-x-[-1]"></video>
                                <div class="nk-face-scan-line"></div>
                                <div class="absolute inset-0 rounded-full border-2 border-dashed border-emerald-400/60 nk-face-ring-spin pointer-events-none"></div>
                            </div>
                            <div id="faceRegStatus" class="text-[11px] font-semibold text-indigo-200 text-center">Position your face in the circle and click Capture</div>
                            <div class="flex items-center gap-2">
                                <button type="button" id="faceRegCaptureBtn" onclick="window.captureAndRegisterFace()" class="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold rounded-xl transition flex items-center gap-1.5 shadow-sm">
                                    <i data-lucide="scan-face" class="w-4 h-4"></i>
                                    <span>Capture &amp; Save Face</span>
                                </button>
                                <button type="button" onclick="window.stopFaceRegCamera()" class="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition">
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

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

    <!-- 10. Dual Auth Modal (Password + AI Face Recognition) for Cloud Settings (#pinLockModal) -->
    <div id="pinLockModal" class="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 hidden flex items-center justify-center p-4">
        <div id="pinLockCard" class="relative bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden transition-all duration-300" onclick="event.stopPropagation()">
            <div id="pinLockHeader" class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between transition-colors duration-300">
                <div class="flex items-center gap-2">
                    <i data-lucide="shield-check" class="w-4 h-4 text-amber-400"></i>
                    <h3 class="font-bold text-sm">Settings Authentication</h3>
                </div>
                <button type="button" onclick="window.closePinLockModal()" class="text-slate-400 hover:text-white p-1 rounded-lg">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>

            <!-- Auth Mode Switcher Tabs -->
            <div class="px-6 pt-4">
                <div class="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                    <button type="button" id="authTabPin" onclick="window.switchAuthTab('pin')" class="py-1.5 px-3 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-2xs transition flex items-center justify-center gap-1.5">
                        <i data-lucide="key-round" class="w-3.5 h-3.5 text-brand-600"></i>
                        <span>Password</span>
                    </button>
                    <button type="button" id="authTabFace" onclick="window.switchAuthTab('face')" class="py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition flex items-center justify-center gap-1.5">
                        <i data-lucide="scan-face" class="w-3.5 h-3.5 text-indigo-600"></i>
                        <span>AI Face ID</span>
                    </button>
                </div>
            </div>

            <!-- Password Form Panel -->
            <form id="pinLockForm" onsubmit="window.verifyDynamicPin(event)" class="p-6 pt-4 space-y-4">
                <div>
                    <label for="pinLockInput" class="block text-xs font-semibold text-slate-700 mb-2 text-center">Enter 4-Digit Password</label>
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

            <!-- AI Face Recognition Panel -->
            <div id="faceLockPanel" class="hidden p-6 pt-4 space-y-4">
                <div class="flex flex-col items-center">
                    <div id="faceAuthRing" class="relative w-48 h-48 rounded-full overflow-hidden border-4 border-indigo-500/80 nk-face-pulse bg-slate-950 flex items-center justify-center shadow-lg">
                        <video id="faceAuthVideo" autoplay muted playsinline class="w-full h-full object-cover scale-x-[-1]"></video>
                        <div id="faceAuthScanLine" class="nk-face-scan-line"></div>
                        <div class="absolute inset-0 rounded-full border-2 border-dashed border-cyan-300/60 nk-face-ring-spin pointer-events-none"></div>
                    </div>
                    <div id="faceAuthStatus" class="mt-3 text-xs font-bold text-slate-700 text-center">Starting AI Face Scanner...</div>
                    <div id="faceAuthSub" class="text-[11px] text-slate-400 text-center mt-0.5">Look directly at the camera</div>
                </div>
                <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button type="button" onclick="window.switchAuthTab('pin')" class="px-3 py-2 text-xs font-semibold text-brand-600 hover:bg-brand-50 rounded-xl">Use Password</button>
                    <div class="flex items-center gap-1.5">
                        <button type="button" id="faceAuthRetryBtn" onclick="window.startFaceAuthScan()" class="hidden px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm">Retry Scan</button>
                        <button type="button" onclick="window.closePinLockModal()" class="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">Cancel</button>
                    </div>
                </div>
            </div>

            <!-- Access Approved Animated Overlay -->
            <div id="pinLockSuccessOverlay" class="hidden absolute inset-0 bg-emerald-600/95 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 z-10">
                <div class="w-16 h-16 rounded-full bg-white/20 border-2 border-white/60 flex items-center justify-center mb-3 nk-pin-pop">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="w-9 h-9 text-white"><path class="nk-check-path" d="M5 13l4 4L19 7"/></svg>
                </div>
                <span class="text-sm font-extrabold tracking-widest uppercase nk-pin-pop">Access Approved</span>
                <span id="pinLockSuccessSub" class="text-[11px] text-emerald-100 mt-1">Unlocking Cloud Settings...</span>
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
                        <p class="text-[11px] text-slate-400">Deleted bills, Udhaar &amp; expenses • Auto-deleted permanently after 30 days</p>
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
                    <button type="button" id="bin-tab-expenses" onclick="window.setBinFilter('expenses')" class="bin-tab-btn px-3 py-1.5 rounded-lg font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition">Expenses</button>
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
                    <i data-lucide="check-circle" class="w-4 h-4 text-emerald-400"></i> Tax Invoice / Receipt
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
            const subEl = document.getElementById('pinLockSuccessSub');
            if (subEl) subEl.textContent = 'Unlocking Cloud Settings...';
            if (modal) {
                modal.classList.remove('hidden');
                window.switchAuthTab('pin');
            }
            window.safeIcons();
        };

        window.closePinLockModal = () => {
            window.stopFaceAuthCamera?.();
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



        // ====================================================================
        // AI Face Recognition Engine (@vladmandic/face-api via jsDelivr CDN)
        // ====================================================================
        const FACE_API_SCRIPT = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.js';
        const FACE_API_MODELS = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model';
        let faceModelsReady = false;
        let faceModelsLoadingPromise = null;
        let faceAuthStream = null;
        let faceAuthTimer = null;
        let faceRegStream = null;

        async function ensureFaceApiLoaded(statusEl = null) {
            if (faceModelsReady && window.faceapi) return true;
            if (faceModelsLoadingPromise) return faceModelsLoadingPromise;

            faceModelsLoadingPromise = (async () => {
                if (!window.faceapi) {
                    if (statusEl) statusEl.textContent = 'Loading AI Face Engine...';
                    await new Promise((resolve, reject) => {
                        const existing = document.querySelector(`script[src="${FACE_API_SCRIPT}"]`);
                        if (existing) {
                            existing.addEventListener('load', resolve, { once: true });
                            existing.addEventListener('error', reject, { once: true });
                            return;
                        }
                        const s = document.createElement('script');
                        s.src = FACE_API_SCRIPT;
                        s.async = true;
                        s.onload = resolve;
                        s.onerror = () => reject(new Error('Failed to load AI Face library'));
                        document.head.appendChild(s);
                    });
                }
                if (statusEl) statusEl.textContent = 'Loading AI Neural Models (first time ~6MB)...';
                await Promise.all([
                    window.faceapi.nets.tinyFaceDetector.loadFromUri(FACE_API_MODELS),
                    window.faceapi.nets.faceLandmark68TinyNet.loadFromUri(FACE_API_MODELS),
                    window.faceapi.nets.faceRecognitionNet.loadFromUri(FACE_API_MODELS)
                ]);
                faceModelsReady = true;
                return true;
            })().catch(err => {
                faceModelsLoadingPromise = null;
                throw err;
            });

            return faceModelsLoadingPromise;
        }

        function stopStreamTracks(stream) {
            if (!stream) return;
            try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
        }

        async function openAnyCameraStream() {
            const attempts = [
                { video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } }, audio: false },
                { video: { facingMode: 'user' }, audio: false },
                { video: true, audio: false }
            ];
            let lastErr = null;
            for (const constraints of attempts) {
                try {
                    return await navigator.mediaDevices.getUserMedia(constraints);
                } catch (err) {
                    lastErr = err;
                    if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
                        throw err;
                    }
                }
            }
            throw lastErr || new Error('No camera found on this device');
        }

        window.stopFaceAuthCamera = () => {
            if (faceAuthTimer) {
                clearInterval(faceAuthTimer);
                faceAuthTimer = null;
            }
            stopStreamTracks(faceAuthStream);
            faceAuthStream = null;
            const vid = document.getElementById('faceAuthVideo');
            if (vid) vid.srcObject = null;
        };

        window.switchAuthTab = (tab) => {
            const pinTab = document.getElementById('authTabPin');
            const faceTab = document.getElementById('authTabFace');
            const pinForm = document.getElementById('pinLockForm');
            const facePanel = document.getElementById('faceLockPanel');
            if (!pinTab || !faceTab || !pinForm || !facePanel) return;

            if (tab === 'face') {
                faceTab.className = 'py-1.5 px-3 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-2xs transition flex items-center justify-center gap-1.5';
                pinTab.className = 'py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition flex items-center justify-center gap-1.5';
                pinForm.classList.add('hidden');
                facePanel.classList.remove('hidden');
                window.startFaceAuthScan();
            } else {
                window.stopFaceAuthCamera();
                pinTab.className = 'py-1.5 px-3 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-2xs transition flex items-center justify-center gap-1.5';
                faceTab.className = 'py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition flex items-center justify-center gap-1.5';
                facePanel.classList.add('hidden');
                pinForm.classList.remove('hidden');
                setTimeout(() => document.getElementById('pinLockInput')?.focus(), 40);
            }
            window.safeIcons();
        };

        window.startFaceAuthScan = async () => {
            window.stopFaceAuthCamera();
            const statusEl = document.getElementById('faceAuthStatus');
            const subEl = document.getElementById('faceAuthSub');
            const retryBtn = document.getElementById('faceAuthRetryBtn');
            const ringEl = document.getElementById('faceAuthRing');
            const scanLine = document.getElementById('faceAuthScanLine');
            const vid = document.getElementById('faceAuthVideo');
            if (retryBtn) retryBtn.classList.add('hidden');
            if (scanLine) scanLine.classList.remove('hidden');
            if (ringEl) {
                ringEl.classList.remove('border-rose-500', 'border-emerald-500');
                ringEl.classList.add('border-indigo-500/80');
            }

            const faces = Array.isArray(window.state.registeredFaces) ? window.state.registeredFaces : [];
            if (faces.length === 0) {
                if (statusEl) statusEl.textContent = 'No Registered Faces Yet';
                if (subEl) subEl.textContent = 'Unlock with Password first, then register your face in Settings.';
                if (scanLine) scanLine.classList.add('hidden');
                return;
            }

            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                if (statusEl) statusEl.textContent = 'Camera Unavailable';
                if (subEl) subEl.textContent = 'Requires HTTPS or localhost. Use Password instead.';
                if (scanLine) scanLine.classList.add('hidden');
                return;
            }

            try {
                await ensureFaceApiLoaded(statusEl);
                if (statusEl) statusEl.textContent = 'Starting camera...';
                faceAuthStream = await openAnyCameraStream();
                if (!vid) return;
                vid.srcObject = faceAuthStream;
                await vid.play();

                if (statusEl) statusEl.textContent = 'Scanning face...';
                if (subEl) subEl.textContent = 'Hold still inside the circle';

                const labeled = faces
                    .filter(f => Array.isArray(f.descriptor) && f.descriptor.length === 128)
                    .map(f => new window.faceapi.LabeledFaceDescriptors(
                        f.name || 'Owner',
                        [new Float32Array(f.descriptor)]
                    ));
                const matcher = new window.faceapi.FaceMatcher(labeled, 0.52);
                const opts = new window.faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 });

                let attempts = 0;
                const maxAttempts = 25;
                let scanningBusy = false;

                faceAuthTimer = setInterval(async () => {
                    if (scanningBusy || !faceAuthStream || vid.readyState < 2) return;
                    scanningBusy = true;
                    attempts++;
                    try {
                        const det = await window.faceapi
                            .detectSingleFace(vid, opts)
                            .withFaceLandmarks(true)
                            .withFaceDescriptor();

                        if (det && det.descriptor) {
                            const match = matcher.findBestMatch(det.descriptor);
                            if (match && match.label !== 'unknown') {
                                window.stopFaceAuthCamera();
                                if (ringEl) {
                                    ringEl.classList.remove('border-indigo-500/80');
                                    ringEl.classList.add('border-emerald-500');
                                }
                                const cb = pendingPinCallback;
                                const okEl = document.getElementById('pinLockSuccessOverlay');
                                const okSub = document.getElementById('pinLockSuccessSub');
                                if (okSub) okSub.textContent = `Welcome, ${match.label}! Unlocking Settings...`;
                                if (okEl) okEl.classList.remove('hidden');
                                setTimeout(() => {
                                    window.closePinLockModal();
                                    if (typeof cb === 'function') cb();
                                }, 750);
                                return;
                            } else {
                                if (statusEl) statusEl.textContent = 'Face detected — Not recognized';
                                if (subEl) subEl.textContent = 'Adjust lighting or try Password';
                            }
                        }

                        if (attempts >= maxAttempts) {
                            window.stopFaceAuthCamera();
                            if (ringEl) {
                                ringEl.classList.remove('border-indigo-500/80');
                                ringEl.classList.add('border-rose-500');
                            }
                            if (scanLine) scanLine.classList.add('hidden');
                            const cardEl = document.getElementById('pinLockCard');
                            if (cardEl) {
                                cardEl.classList.remove('nk-pin-shake');
                                void cardEl.offsetWidth;
                                cardEl.classList.add('nk-pin-shake');
                            }
                            if (statusEl) statusEl.textContent = 'Face Not Recognized';
                            if (subEl) subEl.textContent = 'Click Retry Scan or switch to Password';
                            if (retryBtn) retryBtn.classList.remove('hidden');
                        }
                    } catch (scanErr) {
                        console.warn('Face scan frame warning:', scanErr);
                    } finally {
                        scanningBusy = false;
                    }
                }, 420);
            } catch (err) {
                console.warn('Face Auth error:', err);
                window.stopFaceAuthCamera();
                if (scanLine) scanLine.classList.add('hidden');
                if (statusEl) statusEl.textContent = 'Face ID Error';
                if (subEl) subEl.textContent = err?.message || 'Camera permission denied. Use Password.';
                if (retryBtn) retryBtn.classList.remove('hidden');
            }
        };

        // --- Face Registration & Management inside Settings (#cloud-modal) ---
        window.renderRegisteredFacesList = () => {
            const listEl = document.getElementById('registered-faces-list');
            const badgeEl = document.getElementById('face-reg-count-badge');
            const faces = Array.isArray(window.state.registeredFaces) ? window.state.registeredFaces : [];
            if (badgeEl) badgeEl.textContent = `${faces.length} ${faces.length === 1 ? 'face' : 'faces'}`;
            if (!listEl) return;

            if (faces.length === 0) {
                listEl.innerHTML = `<div class="text-[11px] text-slate-500 bg-white/80 border border-dashed border-indigo-200 rounded-xl px-3 py-2.5 text-center">No faces registered yet. Click <strong>Add New Face</strong> below to enable AI Face ID unlock.</div>`;
                return;
            }

            listEl.innerHTML = faces.map(f => `
                <div class="flex items-center justify-between gap-2.5 bg-white px-3 py-2 rounded-xl border border-indigo-100 shadow-2xs">
                    <div class="flex items-center gap-2.5 min-w-0">
                        ${f.avatar ? `<img src="${f.avatar}" alt="" class="w-8 h-8 rounded-full object-cover border border-indigo-200 flex-shrink-0">` : `<div class="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs flex-shrink-0">${window.escapeHTML((f.name || 'U')[0].toUpperCase())}</div>`}
                        <div class="min-w-0">
                            <div class="text-xs font-bold text-slate-900 truncate">${window.escapeHTML(f.name || 'Authorized User')}</div>
                            <div class="text-[10px] text-slate-400">Added ${window.formatDisplayDate('', f.createdAt)}</div>
                        </div>
                    </div>
                    <button type="button" onclick="window.removeRegisteredFace('${f.id}')" class="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-[11px] font-bold transition flex-shrink-0">
                        Remove
                    </button>
                </div>
            `).join('');
        };

        window.syncRegisteredFacesToCloud = async () => {
            window.saveLocalCache();
            window.renderRegisteredFacesList();
            if (window.cloudWriteDoc) {
                await window.cloudWriteDoc('shop_settings', {
                    id: 'shop_settings',
                    docType: 'settings',
                    shopName: window.state.shopName,
                    shopSub: window.state.shopSub,
                    shopGst: window.state.shopGst,
                    registeredFaces: window.state.registeredFaces || [],
                    updatedAt: new Date().toISOString()
                });
            }
        };

        window.removeRegisteredFace = (faceId) => {
            window.openConfirmModal(
                'Remove Registered Face?',
                'This person will no longer be able to unlock Settings using Face ID.',
                async () => {
                    window.state.registeredFaces = (window.state.registeredFaces || []).filter(f => f.id !== faceId);
                    await window.syncRegisteredFacesToCloud();
                    window.showToast('Face removed from Settings Lock');
                }
            );
        };

        window.stopFaceRegCamera = () => {
            stopStreamTracks(faceRegStream);
            faceRegStream = null;
            const vid = document.getElementById('faceRegVideo');
            if (vid) vid.srcObject = null;
            document.getElementById('faceRegCamBox')?.classList.add('hidden');
        };

        window.toggleFaceRegCamera = async () => {
            const box = document.getElementById('faceRegCamBox');
            const statusEl = document.getElementById('faceRegStatus');
            const vid = document.getElementById('faceRegVideo');
            if (!box || !vid) return;

            if (!box.classList.contains('hidden')) {
                window.stopFaceRegCamera();
                return;
            }

            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                window.showToast('Camera requires HTTPS or localhost', 'error');
                return;
            }

            box.classList.remove('hidden');
            if (statusEl) statusEl.textContent = 'Initializing AI Face Engine...';

            try {
                await ensureFaceApiLoaded(statusEl);
                if (statusEl) statusEl.textContent = 'Starting camera...';
                faceRegStream = await openAnyCameraStream();
                vid.srcObject = faceRegStream;
                await vid.play();
                if (statusEl) statusEl.textContent = 'Look straight into the circle and click Capture & Save Face';
            } catch (err) {
                window.stopFaceRegCamera();
                window.showToast(`Camera / AI Error: ${err?.message || err}`, 'error');
            }
        };

        window.captureAndRegisterFace = async () => {
            const vid = document.getElementById('faceRegVideo');
            const statusEl = document.getElementById('faceRegStatus');
            const nameInp = document.getElementById('faceRegNameInput');
            const btn = document.getElementById('faceRegCaptureBtn');
            if (!vid || !faceRegStream || vid.readyState < 2) {
                window.showToast('Camera is not ready yet', 'warning');
                return;
            }

            const personName = (nameInp?.value || '').trim() || `Owner ${(window.state.registeredFaces?.length || 0) + 1}`;
            if (btn) btn.disabled = true;
            if (statusEl) statusEl.textContent = 'Analyzing facial features with AI...';

            try {
                const opts = new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.45 });
                const det = await window.faceapi
                    .detectSingleFace(vid, opts)
                    .withFaceLandmarks(true)
                    .withFaceDescriptor();

                if (!det || !det.descriptor) {
                    if (statusEl) statusEl.textContent = 'No face detected! Improve lighting & look directly at the camera.';
                    window.showToast('No face detected — please center your face', 'warning');
                    return;
                }

                // Capture compact 96x96 avatar thumbnail
                const canvas = document.createElement('canvas');
                canvas.width = 96;
                canvas.height = 96;
                const ctx = canvas.getContext('2d');
                const minDim = Math.min(vid.videoWidth, vid.videoHeight);
                const sx = (vid.videoWidth - minDim) / 2;
                const sy = (vid.videoHeight - minDim) / 2;
                ctx.translate(96, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(vid, sx, sy, minDim, minDim, 0, 0, 96, 96);
                const avatar = canvas.toDataURL('image/jpeg', 0.65);

                const newFace = {
                    id: 'face_' + Date.now(),
                    name: personName,
                    descriptor: Array.from(det.descriptor),
                    avatar,
                    createdAt: Date.now()
                };

                window.state.registeredFaces = [...(window.state.registeredFaces || []), newFace];
                await window.syncRegisteredFacesToCloud();

                if (nameInp) nameInp.value = '';
                window.stopFaceRegCamera();
                window.showToast(`Face registered for "${personName}" & synced to Cloud!`);
            } catch (err) {
                console.warn('Face register error:', err);
                window.showToast(`Registration failed: ${err?.message || err}`, 'error');
            } finally {
                if (btn) btn.disabled = false;
            }
        };


        window.registerFaceFromPhoto = async (event) => {
            const file = event?.target?.files?.[0];
            if (!file) return;
            const nameInp = document.getElementById('faceRegNameInput');
            const personName = (nameInp?.value || '').trim() || `Owner ${(window.state.registeredFaces?.length || 0) + 1}`;
            window.showToast('Analyzing photo with AI...', 'warning');

            try {
                await ensureFaceApiLoaded();
                const imgUrl = URL.createObjectURL(file);
                const img = new Image();
                await new Promise((res, rej) => {
                    img.onload = res;
                    img.onerror = () => rej(new Error('Could not read image file'));
                    img.src = imgUrl;
                });

                const opts = new window.faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 });
                const det = await window.faceapi
                    .detectSingleFace(img, opts)
                    .withFaceLandmarks(true)
                    .withFaceDescriptor();

                URL.revokeObjectURL(imgUrl);

                if (!det || !det.descriptor) {
                    window.showToast('No face detected in photo. Use a clear front-facing photo.', 'error');
                    return;
                }

                const canvas = document.createElement('canvas');
                canvas.width = 96;
                canvas.height = 96;
                const ctx = canvas.getContext('2d');
                const minDim = Math.min(img.naturalWidth, img.naturalHeight);
                const sx = (img.naturalWidth - minDim) / 2;
                const sy = (img.naturalHeight - minDim) / 2;
                ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, 96, 96);
                const avatar = canvas.toDataURL('image/jpeg', 0.65);

                const newFace = {
                    id: 'face_' + Date.now(),
                    name: personName,
                    descriptor: Array.from(det.descriptor),
                    avatar,
                    createdAt: Date.now()
                };

                window.state.registeredFaces = [...(window.state.registeredFaces || []), newFace];
                await window.syncRegisteredFacesToCloud();
                if (nameInp) nameInp.value = '';
                window.showToast(`Face registered from photo for "${personName}"!`);
            } catch (err) {
                console.warn('Photo face register error:', err);
                window.showToast(`Photo AI Error: ${err?.message || err}`, 'error');
            } finally {
                if (event?.target) event.target.value = '';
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

        // Shared Date Filter Helper (Used across Sales, Expenses, and Udhaar)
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
                recordYMD = toLocalYMD(new Date(Number(timestamp)));
            } else {
                return true;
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
            expenses: [],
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
            registeredFaces: [],
            activeReceiptSale: null
        };

        window.loadLocalCache = () => {
            try {
                const raw = localStorage.getItem(LOCAL_CACHE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    window.state.sales = Array.isArray(parsed.sales) ? parsed.sales : [];
                    window.state.expenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
                    window.state.udhaar = Array.isArray(parsed.udhaar) ? parsed.udhaar : [];
                    window.state.bin = Array.isArray(parsed.bin) ? parsed.bin : [];
                    if (parsed.shopName) window.state.shopName = parsed.shopName;
                    if (parsed.shopSub) window.state.shopSub = parsed.shopSub;
                    if (parsed.shopGst) window.state.shopGst = parsed.shopGst;
                    if (Array.isArray(parsed.registeredFaces)) window.state.registeredFaces = parsed.registeredFaces;
                }
            } catch (e) {
                console.warn('Cache parse warning:', e);
            }
        }

        window.saveLocalCache = () => {
            try {
                localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify({
                    sales: window.state.sales,
                    expenses: window.state.expenses,
                    udhaar: window.state.udhaar,
                    bin: window.state.bin,
                    shopName: window.state.shopName,
                    shopSub: window.state.shopSub,
                    shopGst: window.state.shopGst,
                    registeredFaces: window.state.registeredFaces || []
                }));
            } catch (e) {}
        }

        window.escapeHTML = (str) => String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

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
            toast.innerHTML = `<span>${message}</span>`;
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
            expenses: 'expense',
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

            if (!permanent && existing && ['sales', 'expenses', 'udhaar'].includes(stateKey)) {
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
                container.innerHTML = `<div class="py-12 text-center text-slate-400 text-xs">Recycle Bin is empty. Deleted bills, Udhaar &amp; expenses appear here for 30 days.</div>`;
                return;
            }

            const now = Date.now();
            container.innerHTML = filtered.map(item => {
                const origType = item.originalType || 'sales';
                const badgeMap = {
                    sales: { label: 'Bill / Invoice', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
                    udhaar: { label: 'Udhaar', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                    expenses: { label: 'Expense', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
                };
                const badge = badgeMap[origType] || badgeMap.sales;

                const title = origType === 'sales'
                    ? `${item.invoiceNo || 'Invoice'} — ${item.customerName || 'Walk-in'}`
                    : origType === 'udhaar'
                    ? `${item.partyName || 'Party'} (${item.type || 'Udhaar'})`
                    : `${item.title || 'Expense'} (${item.category || ''})`;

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
                            <button type="button" onclick="window.restoreFromBin('${item.id}')" class="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition">
                                Restore
                            </button>
                            <button type="button" onclick="window.permanentDeleteFromBin('${item.id}')" class="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold transition">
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
            if (gstEl) gstEl.textContent = shopGst;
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
        window.viewInvoice = (saleId, fallbackSaleObj = null) => {
            const s = window.state.sales.find(item => item.id === saleId) || fallbackSaleObj;
            if (!s) return;
            window.state.activeReceiptSale = s;

            let items = [];
            try { items = typeof s.items === 'string' ? JSON.parse(s.items) : (s.items || []); } catch(e) {}

            document.getElementById('rcpt-shop-title').textContent = window.state.shopName;
            document.getElementById('rcpt-shop-sub').textContent = window.state.shopSub;
            const gstEl = document.getElementById('rcpt-shop-gst');
            if (gstEl) gstEl.textContent = window.state.shopGst;
            document.getElementById('rcpt-invoice-no').textContent = s.invoiceNo;
            document.getElementById('rcpt-customer').textContent = s.customerName;
            document.getElementById('rcpt-phone').textContent = s.customerPhone || '';
            document.getElementById('rcpt-date').textContent = window.formatDisplayDate(s.dateStr, s.timestamp);
            const advPaidVal = s.advancePaid !== undefined ? Number(s.advancePaid) : ((Number(s.cashAmount) || 0) + (Number(s.onlineAmount) || 0));
            const remDueVal = s.remainingAmount !== undefined ? Number(s.remainingAmount) : (s.paymentMode === 'Advance' ? Math.max(0, (Number(s.grandTotal) || 0) - advPaidVal) : 0);
            document.getElementById('rcpt-mode').textContent = `Paid via ${window.formatPaymentLabel(s.paymentMode, s.cashAmount, s.onlineAmount, remDueVal)}`;

            document.getElementById('rcpt-items-body').innerHTML = items.map(it => `
                <tr>
                    <td class="py-1.5 font-medium text-slate-800">${window.escapeHTML(it.name)}</td>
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
            let items = [];
            try { items = typeof s.items === 'string' ? JSON.parse(s.items) : (s.items || []); } catch (e) {}

            const advPaidVal = s.advancePaid !== undefined ? Number(s.advancePaid) : ((Number(s.cashAmount) || 0) + (Number(s.onlineAmount) || 0));
            const remDueVal = s.remainingAmount !== undefined ? Number(s.remainingAmount) : (s.paymentMode === 'Advance' ? Math.max(0, (Number(s.grandTotal) || 0) - advPaidVal) : 0);
            const hasAdvance = (s.paymentMode === 'Advance' || remDueVal > 0);
            const payLabel = window.formatPaymentLabel(s.paymentMode, s.cashAmount, s.onlineAmount, remDueVal);

            const esc = (v) => String(v ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const itemsRowsHtml = items.map(it => `
                <tr>
                    <td class="col-item">${esc(it.name)}</td>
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
            const lines = items.map(i => `• ${i.name} (x${i.qty}) - ₹${i.price * i.qty}`).join('%0A');
            const advPaidW = s.advancePaid !== undefined ? Number(s.advancePaid) : ((Number(s.cashAmount) || 0) + (Number(s.onlineAmount) || 0));
            const remDueW = s.remainingAmount !== undefined ? Number(s.remainingAmount) : (s.paymentMode === 'Advance' ? Math.max(0, (Number(s.grandTotal) || 0) - advPaidW) : 0);
            const advLine = (s.paymentMode === 'Advance' || remDueW > 0)
                ? `%0A*Advance Paid: ₹${advPaidW}*%0A*Remaining Balance Due: ₹${remDueW}*`
                : '';
            const exchLine = Number(s.exchangeCredit) > 0
                ? `%0A*Less Exchange Credit${s.exchangeRefInvoiceNo ? ' (' + s.exchangeRefInvoiceNo + ')' : ''}: -₹${s.exchangeCredit}*${Number(s.exchangeBalanceDue) > 0 ? '%0A*Balance / Store Credit: ₹' + s.exchangeBalanceDue + '*' : ''}`
                : '';
            const text = `*${window.state.shopName}*%0AInvoice: ${s.invoiceNo}%0ADate: ${window.formatDisplayDate(s.dateStr, s.timestamp)}%0ACustomer: ${s.customerName}%0A----------------%0A${lines}%0A----------------%0A${exchLine ? 'Subtotal: ₹' + s.subtotal + exchLine + '%0A' : ''}*Net Total: ₹${s.grandTotal}* (${window.formatPaymentLabel(s.paymentMode, s.cashAmount, s.onlineAmount, remDueW)})${advLine}%0AThank you for shopping with us!`;
            const digits = (s.customerPhone || '').replace(/\D/g, '');
            const url = digits.length >= 10 ? `https://wa.me/91${digits.slice(-10)}?text=${text}` : `https://wa.me/?text=${text}`;
            window.open(url, '_blank');
        };

// 7. Cloud Modal (Password Protected), Branding, Backup & Wipe Handlers
        window.openCloudModal = () => {
            window.requireCloudPin(() => {
                window.applyBrandingToDOM(true);
                window.renderRegisteredFacesList?.();
                document.getElementById('cloud-modal').classList.remove('hidden');
                window.safeIcons();
            });
        };

        window.closeCloudModal = () => {
            window.stopFaceRegCamera?.();
            document.getElementById('cloud-modal').classList.add('hidden');
        };

        window.saveShopBranding = async (e) => {
            if (e && typeof e.preventDefault === 'function') e.preventDefault();
            const nameEl = document.getElementById('shopNameInput');
            const subEl = document.getElementById('shopSubInput');
            const gstEl = document.getElementById('shopGstInput');

            const name = (nameEl?.value || '').trim() || 'NAWAB KURTA';
            const sub = (subEl?.value || '').trim() || 'Shaheen Bagh, New Delhi • Ph: +91 98765 43210';
            const gst = (gstEl?.value || '').trim() || 'GSTIN: 07AABCN1234F1Z5';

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
                    registeredFaces: window.state.registeredFaces || [],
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
                'This will permanently delete all sales invoices, expenses, and Udhaar entries from both /nawab_kurta in Firebase Cloud and local storage.',
                async () => {
                    if (window.executeCloudAndLocalWipe) {
                        await window.executeCloudAndLocalWipe(true);
                    } else {
                        window.state.sales = [];
                        window.state.expenses = [];
                        window.state.udhaar = [];
                        window.state.cart = [];
                        localStorage.removeItem(LOCAL_CACHE_KEY);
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
                expenses: window.state.expenses,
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
                if (Array.isArray(data.sales)) {
                    for (const s of data.sales) await window.saveDocument('sales', s);
                }
                if (Array.isArray(data.expenses)) {
                    for (const e of data.expenses) await window.saveDocument('expenses', e);
                }
                if (Array.isArray(data.udhaar)) {
                    for (const u of data.udhaar) await window.saveDocument('udhaar', u);
                }
                if (Array.isArray(data.bin) && data.bin.length > 0) {
                    const existingIds = new Set((window.state.bin || []).map(b => b.id));
                    for (const b of data.bin) {
                        if (!b || !b.id) continue;
                        const binDoc = { ...b, docType: 'bin', recordType: 'bin' };
                        if (!existingIds.has(binDoc.id)) {
                            window.state.bin.push(binDoc);
                            existingIds.add(binDoc.id);
                        }
                        if (window.cloudWriteDoc) {
                            await window.cloudWriteDoc(binDoc.id, binDoc);
                        }
                    }
                    window.saveLocalCache();
                }
                if (data.shopName || data.shopSub || data.shopGst) {
                    if (data.shopName) window.state.shopName = data.shopName;
                    if (data.shopSub) window.state.shopSub = data.shopSub;
                    if (data.shopGst) window.state.shopGst = data.shopGst;
                    window.saveLocalCache();
                    window.applyBrandingToDOM(true);
                    if (window.cloudWriteDoc) {
                        await window.cloudWriteDoc('shop_settings', {
                            id: 'shop_settings',
                            docType: 'settings',
                            shopName: window.state.shopName,
                            shopSub: window.state.shopSub,
                            shopGst: window.state.shopGst,
                            updatedAt: new Date().toISOString()
                        });
                    }
                }
                window.refreshAllViews();
                window.showToast('Backup restored and synced to /nawab_kurta!');
                window.closeCloudModal();
            } catch (err) {
                window.showToast('Failed to parse backup JSON file', 'error');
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

        const activeCollectionName = 'nawab_kurta';
        const activeFirebaseConfig = { ...DEFAULT_FIREBASE_CONFIG };
        let db = null;
        let unsubscribeSnapshot = null;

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
            if (!db) {
                window.showToast('Saved locally (Offline Mode — will auto-sync when online)', 'warning');
                return false;
            }
            try {
                await setDoc(doc(db, activeCollectionName, strId), payload);
                return true;
            } catch (err) {
                console.warn('Firestore write error:', err);
                updateSyncBadge('ERROR', err.code || err.message);
                window.showToast(`Cloud sync error (${err.code || 'check rules'}): Saved in local cache`, 'error');
                return false;
            }
        };

        // Remove document from Firestore with offline queue tracking so deleted items never resurrect
        window.cloudRemoveDoc = async (docId) => {
            const strId = String(docId);
            const pendingDeletes = getPendingDeletes();
            pendingDeletes.add(strId);
            savePendingDeletes(pendingDeletes);

            if (!db) return false;
            try {
                await deleteDoc(doc(db, activeCollectionName, strId));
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
            if (!db || recordsWithIds.length === 0) return 0;
            const CHUNK_SIZE = 450;
            let totalCommitted = 0;
            for (let i = 0; i < recordsWithIds.length; i += CHUNK_SIZE) {
                const chunk = recordsWithIds.slice(i, i + CHUNK_SIZE);
                const batch = writeBatch(db);
                chunk.forEach(({ id, data, merge }) => {
                    const ref = doc(db, activeCollectionName, String(id));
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
                window.state.expenses.forEach(e => {
                    batchItems.push({ id: e.id, data: { ...e, docType: 'expense', recordType: 'expense' } });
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
            if (!db) {
                window.showToast('Firestore not connected yet', 'error');
                return;
            }
            try {
                const nowIso = new Date().toISOString();
                await setDoc(doc(db, activeCollectionName, 'shop_settings'), {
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

        window.executeCloudAndLocalWipe = async (notify = true) => {
            const wipeTs = Date.now();
            window.state.sales = [];
            window.state.expenses = [];
            window.state.udhaar = [];
            window.state.bin = [];
            window.state.cart = [];
            localStorage.removeItem(LOCAL_CACHE_KEY);
            localStorage.removeItem(PENDING_DELETES_KEY);
            localStorage.setItem(LAST_WIPE_KEY, String(wipeTs));
            window.refreshAllViews();

            if (db) {
                try {
                    const snap = await getDocs(collection(db, activeCollectionName));
                    const docsToDelete = snap.docs.map(d => d.id).filter(id => id !== 'shop_settings');
                    const CHUNK_SIZE = 450;
                    for (let i = 0; i < docsToDelete.length; i += CHUNK_SIZE) {
                        const batch = writeBatch(db);
                        docsToDelete.slice(i, i + CHUNK_SIZE).forEach(docId => {
                            batch.delete(doc(db, activeCollectionName, docId));
                        });
                        await batch.commit();
                    }
                    // Broadcast wipe timestamp via shop_settings so other devices clear stale localStorage instead of re-uploading
                    await setDoc(doc(db, activeCollectionName, 'shop_settings'), {
                        id: 'shop_settings',
                        docType: 'settings',
                        shopName: window.state.shopName,
                        shopSub: window.state.shopSub,
                        shopGst: window.state.shopGst,
                        lastWipedAt: wipeTs,
                        updatedAt: new Date(wipeTs).toISOString()
                    }, { merge: true });
                } catch (err) {
                    console.warn('Cloud wipe warning:', err);
                    window.showToast(`Cloud wipe warning: ${err.message}`, 'warning');
                }
            }
            if (notify) {
                window.closeCloudModal();
                window.showToast('All previous shop data wiped across all devices! Starting 100% fresh.');
            }
        };

        // Smart Bi-Directional Merge Helper: Preserves newer/offline local records & pushes them to Cloud
        function mergeCloudAndLocalList(cloudList, localList, pendingDeletes, normalizeFn = null, docTypeTag = '', cloudWipedAt = 0) {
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
                if (cloudWipedAt > 0 && getRecordTime(normLocal) <= cloudWipedAt) return;
                if (!mergedMap.has(strId)) {
                    // Record exists in local cache but not in cloud yet -> keep & auto-push
                    mergedMap.set(strId, normLocal);
                    unsyncedToPush.push({
                        id: strId,
                        data: docTypeTag ? { ...normLocal, docType: docTypeTag, recordType: docTypeTag } : normLocal
                    });
                } else {
                    const cItem = mergedMap.get(strId);
                    if (getRecordTime(normLocal) > getRecordTime(cItem)) {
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
                if (unsubscribeSnapshot) {
                    unsubscribeSnapshot();
                    unsubscribeSnapshot = null;
                }

                updateSyncBadge('SYNCING', `Connecting to /${activeCollectionName}...`);

                let app;
                if (getApps().length === 0) {
                    app = initializeApp(activeFirebaseConfig);
                    db = initializeFirestore(app, { experimentalForceLongPolling: true });
                } else {
                    app = getApp();
                    if (!db) {
                        try {
                            db = initializeFirestore(app, { experimentalForceLongPolling: true });
                        } catch (initErr) {
                            db = getFirestore(app);
                        }
                    }
                }

                unsubscribeSnapshot = onSnapshot(collection(db, activeCollectionName), async (snap) => {
                    window.state.isCloudConnected = true;
                    window.state.totalCloudDocs = snap.size;

                    const pendingDeletes = getPendingDeletes();

                    // Flush any queued offline deletes to Firestore first
                    if (pendingDeletes.size > 0) {
                        for (const delId of Array.from(pendingDeletes)) {
                            try {
                                await deleteDoc(doc(db, activeCollectionName, delId));
                                pendingDeletes.delete(delId);
                            } catch (e) {}
                        }
                        savePendingDeletes(pendingDeletes);
                    }

                    const cloudSales = [];
                    const cloudExpenses = [];
                    const cloudUdhaar = [];
                    const cloudBin = [];
                    let cloudWipedAt = 0;

                    snap.docs.forEach(docSnap => {
                        const data = docSnap.data() || {};
                        const id = docSnap.id;
                        if (pendingDeletes.has(String(id))) return;

                        const type = data.docType || data.recordType || '';

                        if (id === 'shop_settings' || type === 'settings') {
                            if (data.shopName) window.state.shopName = data.shopName;
                            if (data.shopSub) window.state.shopSub = data.shopSub;
                            if (data.shopGst) window.state.shopGst = data.shopGst;
                            if (Array.isArray(data.registeredFaces)) window.state.registeredFaces = data.registeredFaces;
                            if (Number(data.lastWipedAt) > cloudWipedAt) {
                                cloudWipedAt = Number(data.lastWipedAt);
                            }
                            window.applyBrandingToDOM(false);
                            return;
                        }

                        const record = { id, ...data };
                        if (type === 'bin' || Boolean(data.deletedAt)) {
                            cloudBin.push(record);
                        } else if (type === 'sale' || id.startsWith('sale_')) {
                            cloudSales.push(record);
                        } else if (type === 'expense' || id.startsWith('exp_')) {
                            cloudExpenses.push(record);
                        } else if (type === 'udhaar' || id.startsWith('udh_')) {
                            cloudUdhaar.push(record);
                        }
                    });

                    // If another device triggered a full wipe, clear this device's stale local cache before merging
                    const localWipedAt = Number(localStorage.getItem(LAST_WIPE_KEY)) || 0;
                    if (cloudWipedAt > localWipedAt) {
                        window.state.sales = [];
                        window.state.expenses = [];
                        window.state.udhaar = [];
                        window.state.bin = [];
                        window.state.cart = [];
                        localStorage.removeItem(LOCAL_CACHE_KEY);
                        localStorage.removeItem(PENDING_DELETES_KEY);
                        localStorage.setItem(LAST_WIPE_KEY, String(cloudWipedAt));
                    }

                    // Smart merge so offline-created or newer local records are never wiped out on page load
                    const salesMerge = mergeCloudAndLocalList(cloudSales, window.state.sales, pendingDeletes, null, 'sale', cloudWipedAt);
                    const expMerge = mergeCloudAndLocalList(cloudExpenses, window.state.expenses, pendingDeletes, null, 'expense', cloudWipedAt);
                    const udhMerge = mergeCloudAndLocalList(cloudUdhaar, window.state.udhaar, pendingDeletes, null, 'udhaar', cloudWipedAt);
                    const binMerge = mergeCloudAndLocalList(cloudBin, window.state.bin, pendingDeletes, null, 'bin', cloudWipedAt);

                    window.state.sales = salesMerge.sortedList;
                    window.state.expenses = expMerge.sortedList;
                    window.state.udhaar = udhMerge.sortedList;
                    window.state.bin = binMerge.sortedList;
                    window.purgeExpiredBinItems();

                    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify({
                        sales: window.state.sales,
                        expenses: window.state.expenses,
                        udhaar: window.state.udhaar,
                        bin: window.state.bin,
                        shopName: window.state.shopName,
                        shopSub: window.state.shopSub,
                        shopGst: window.state.shopGst,
                        registeredFaces: window.state.registeredFaces || []
                    }));

                    updateSyncBadge('CONNECTED');
                    window.refreshAllViews();

                    // Auto-push any unsynced local records discovered during the merge
                    const allUnsynced = [
                        ...salesMerge.unsyncedToPush,
                        ...expMerge.unsyncedToPush,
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
                console.warn('Firebase init error:', err);
                updateSyncBadge('ERROR', err.code || err.message);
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
