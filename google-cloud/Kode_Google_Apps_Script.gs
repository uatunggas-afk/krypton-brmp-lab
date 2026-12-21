/**
 * ============================================================================
 * KRYPTON BRMP UNGGAS — BACKEND CLOUD GOOGLE DRIVE & GOOGLE SHEETS TERPUSAT
 * ============================================================================
 * Fungsi Skrip Ini:
 * 1. Menjadikan Google Drive sebagai penyimpanan otomatis SEMUA berkas upload
 *    pengujian (Surat Permohonan, Billing SIMPONI, Bukti Bayar, LHU PDF, Lampiran F 7.9)
 *    yang tersusun rapi di dalam subfolder otomatis.
 * 2. Menjadikan Google Sheets sebagai database terpusat multi-perangkat untuk
 *    Akun Pelanggan/Admin, Pengajuan & 6 Tahap Uji, Kaji Ulang F 7.1, Pengaduan F 7.9,
 *    Survei IKM, sekaligus menyediakan tab "Rekap_Pelayanan" siap baca/cetak Excel.
 *
 * CARA PASANG SINGKAT (3 MENIT):
 * 1. Buka https://script.google.com -> klik "+ Proyek baru" (New project).
 * 2. Hapus isi Code.gs bawaan, lalu tempel (paste) seluruh isi file ini dan klik Simpan (Ctrl+S).
 * 3. Pastikan fungsi terpilih di toolbar atas adalah "setupDatabaseAwal", lalu klik "Jalankan" (Run)
 *    -> Klik "Tinjau izin" (Review permissions) -> Pilih akun Google Lab -> Klik "Lanjutan" (Advanced)
 *    -> Klik "Buka ... (tidak aman / unsafe)" -> Klik "Izinkan" (Allow).
 * 4. Klik tombol "Terapkan" (Deploy) di kanan atas -> "Deployment baru" (New deployment):
 *    - Pilih jenis (ikon roda gigi): "Aplikasi web" (Web app)
 *    - Jalankan sebagai (Execute as): "Saya" (Me)
 *    - Siapa yang memiliki akses (Who has access): "Siapa saja" (Anyone)
 *    - Klik "Terapkan" (Deploy) -> Salin URL Aplikasi Web (berakhiran /exec).
 * 5. Tempelkan URL /exec tersebut pada file src/config/cloudConfig.ts di proyek KRYPTON Anda.
 * ============================================================================
 */

// OPSIONAL: Kosongkan ('') agar folder dibuat otomatis di Google Drive Anda.
// Jika ingin memakai folder Google Drive tertentu yang sudah ada, isi ID foldernya di sini.
var CUSTOM_DRIVE_FOLDER_ID = '';

var ROOT_FOLDER_NAME = 'KRYPTON_BRMP_Database_Cloud';
var SPREADSHEET_NAME = 'KRYPTON_Database_Terpusat_BRMP';
var CHUNK_SIZE = 45000; // Aman di bawah batas 50.000 karakter per sel Google Sheets

var SUBFOLDER_NAMES = {
  '01_Surat_Permohonan': '01_Surat_Permohonan',
  '02_Billing_SIMPONI': '02_Billing_SIMPONI',
  '03_Bukti_Pembayaran': '03_Bukti_Pembayaran',
  '04_Laporan_Hasil_Uji_LHU': '04_Laporan_Hasil_Uji_LHU',
  '05_Lampiran_Pengaduan_F79': '05_Lampiran_Pengaduan_F79',
  'Dokumen_Lainnya': '06_Dokumen_Lainnya'
};

/**
 * Jalankan fungsi ini 1x pertama kali di editor Google Apps Script untuk
 * memberikan izin akses Drive & Sheets sekaligus membuat folder & spreadsheet otomatis.
 */
function setupDatabaseAwal() {
  var ws = ensureWorkspace_();
  ensureDefaultAdmin_(ws.ss);
  Logger.log('=== INSTALASI DATABASE CLOUD KRYPTON BERHASIL ===');
  Logger.log('Folder Google Drive : ' + ws.rootFolder.getUrl());
  Logger.log('Google Spreadsheet  : ' + ws.ss.getUrl());
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'ping';
    var ws = ensureWorkspace_();

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        service: 'KRYPTON BRMP Google Drive & Sheets Cloud Database',
        status: 'ACTIVE',
        meta: {
          folderUrl: ws.rootFolder.getUrl(),
          spreadsheetUrl: ws.ss.getUrl()
        },
        message: 'Koneksi Google Drive & Google Sheets aktif dan siap digunakan.'
      });
    }

    if (action === 'loadState') {
      ensureDefaultAdmin_(ws.ss);
      var users = readJsonRecords_(ws.ss.getSheetByName('DB_Users'), 8);
      var submissions = readJsonRecords_(ws.ss.getSheetByName('DB_Submissions'), 8);
      var complaints = readJsonRecords_(ws.ss.getSheetByName('DB_Complaints'), 6);

      return jsonResponse_({
        ok: true,
        users: users,
        submissions: submissions,
        complaints: complaints,
        meta: {
          folderUrl: ws.rootFolder.getUrl(),
          spreadsheetUrl: ws.ss.getUrl()
        },
        updatedAt: new Date().toISOString()
      });
    }

    if (action === 'getFile') {
      var fileId = (e.parameter.fileId || '').trim();
      var driveFileId = (e.parameter.driveFileId || '').trim();
      var storedMime = '';

      var fileMeta = findFileRow_(ws.ss.getSheetByName('DB_Files'), fileId);
      if (!driveFileId && fileMeta) {
        driveFileId = fileMeta.driveFileId;
      }
      if (fileMeta && fileMeta.mimeType) {
        storedMime = fileMeta.mimeType;
      }

      if (!driveFileId) {
        return jsonResponse_({ ok: false, error: 'Berkas tidak ditemukan di indeks Google Drive.' });
      }

      var driveFile = DriveApp.getFileById(driveFileId);
      var blob = driveFile.getBlob();
      var mimeType = storedMime || blob.getContentType() || 'application/octet-stream';
      var base64 = Utilities.base64Encode(blob.getBytes());

      return jsonResponse_({
        ok: true,
        fileId: fileId,
        driveFileId: driveFileId,
        driveViewUrl: driveFile.getUrl(),
        mimeType: mimeType,
        dataUrl: 'data:' + mimeType + ';base64,' + base64
      });
    }

    return jsonResponse_({ ok: false, error: 'Parameter action GET tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(rawBody);
    var action = String(body.action || '');
    var ws = ensureWorkspace_();

    if (action === 'uploadFile') {
      var fileId = String(body.fileId || ('FILE_' + new Date().getTime()));
      var fileName = String(body.fileName || 'dokumen.pdf');
      var mimeType = String(body.mimeType || 'application/octet-stream');
      var sizeBytes = Number(body.size || 0);
      var dataUrl = String(body.dataUrl || '');
      var uploadedBy = String(body.uploadedBy || 'Pengguna KRYPTON');
      var categoryKey = String(body.category || 'Dokumen_Lainnya');
      var refCode = String(body.refCode || '').trim();

      var commaIdx = dataUrl.indexOf(',');
      var rawBase64 = commaIdx >= 0 ? dataUrl.substring(commaIdx + 1) : dataUrl;
      var bytes = Utilities.base64Decode(rawBase64);

      var targetSubfolderName = SUBFOLDER_NAMES[categoryKey] || SUBFOLDER_NAMES['Dokumen_Lainnya'];
      var targetFolder = getOrCreateSubfolder_(ws.rootFolder, targetSubfolderName);
      var driveFileName = refCode ? ('[' + refCode + '] ' + fileName) : fileName;

      var blob = Utilities.newBlob(bytes, mimeType, driveFileName);
      var createdFile = targetFolder.createFile(blob);
      var driveId = createdFile.getId();
      var driveUrl = createdFile.getUrl();
      var nowIso = new Date().toISOString();

      var filesSheet = ws.ss.getSheetByName('DB_Files');
      upsertRowById_(filesSheet, fileId, [
        fileId,
        driveId,
        targetSubfolderName,
        refCode || '-',
        fileName,
        mimeType,
        sizeBytes,
        driveUrl,
        uploadedBy,
        nowIso
      ]);

      return jsonResponse_({
        ok: true,
        fileId: fileId,
        driveFileId: driveId,
        driveViewUrl: driveUrl
      });
    }

    if (action === 'upsertUser') {
      var u = body.user;
      if (!u || !u.id) return jsonResponse_({ ok: false, error: 'Data user tidak valid.' });
      saveUserToSheet_(ws.ss.getSheetByName('DB_Users'), u);
      return jsonResponse_({ ok: true, id: u.id });
    }

    if (action === 'deleteUser') {
      var userId = String(body.userId || '');
      deleteRowsByColumnValue_(ws.ss.getSheetByName('DB_Users'), 1, userId);
      return jsonResponse_({ ok: true, deletedId: userId });
    }

    if (action === 'upsertSubmission') {
      var sub = body.submission;
      if (!sub || !sub.id) return jsonResponse_({ ok: false, error: 'Data pengajuan tidak valid.' });
      saveSubmissionToSheets_(ws.ss, sub);
      return jsonResponse_({ ok: true, id: sub.id });
    }

    if (action === 'deleteSubmission') {
      var subId = String(body.submissionId || '');
      deleteRowsByColumnValue_(ws.ss.getSheetByName('DB_Submissions'), 1, subId);
      deleteRowsByColumnValue_(ws.ss.getSheetByName('Rekap_Pelayanan'), 1, subId);
      deleteRowsByColumnValue_(ws.ss.getSheetByName('DB_Complaints'), 2, subId);
      return jsonResponse_({ ok: true, deletedId: subId });
    }

    if (action === 'upsertComplaint') {
      var comp = body.complaint;
      if (!comp || !comp.id) return jsonResponse_({ ok: false, error: 'Data pengaduan tidak valid.' });
      saveComplaintToSheet_(ws.ss.getSheetByName('DB_Complaints'), comp);
      if (body.updatedSubmission && body.updatedSubmission.id) {
        saveSubmissionToSheets_(ws.ss, body.updatedSubmission);
      }
      return jsonResponse_({ ok: true, id: comp.id });
    }

    return jsonResponse_({ ok: false, error: 'Action POST tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// FUNGSI INTERNAL PENYIAPAN GOOGLE DRIVE & GOOGLE SHEETS OTOMATIS
// ============================================================================

function ensureWorkspace_() {
  var props = PropertiesService.getScriptProperties();
  var rootFolder = null;

  if (CUSTOM_DRIVE_FOLDER_ID && CUSTOM_DRIVE_FOLDER_ID.trim() !== '') {
    rootFolder = DriveApp.getFolderById(CUSTOM_DRIVE_FOLDER_ID.trim());
  } else {
    var savedFolderId = props.getProperty('KRYPTON_ROOT_FOLDER_ID');
    if (savedFolderId) {
      try {
        var f = DriveApp.getFolderById(savedFolderId);
        if (!f.isTrashed()) rootFolder = f;
      } catch (ignore) {}
    }
    if (!rootFolder) {
      var iter = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
      while (iter.hasNext()) {
        var candidate = iter.next();
        if (!candidate.isTrashed()) {
          rootFolder = candidate;
          break;
        }
      }
    }
    if (!rootFolder) {
      rootFolder = DriveApp.createFolder(ROOT_FOLDER_NAME);
    }
    props.setProperty('KRYPTON_ROOT_FOLDER_ID', rootFolder.getId());
  }

  // Pastikan seluruh subfolder dokumen tersedia
  for (var key in SUBFOLDER_NAMES) {
    if (SUBFOLDER_NAMES.hasOwnProperty(key)) {
      getOrCreateSubfolder_(rootFolder, SUBFOLDER_NAMES[key]);
    }
  }

  // Pastikan Google Spreadsheet terpusat tersedia di dalam rootFolder
  var ss = null;
  var savedSsId = props.getProperty('KRYPTON_SPREADSHEET_ID');
  if (savedSsId) {
    try {
      var ssFile = DriveApp.getFileById(savedSsId);
      if (!ssFile.isTrashed()) {
        ss = SpreadsheetApp.openById(savedSsId);
      }
    } catch (ignore2) {}
  }

  if (!ss) {
    var filesInRoot = rootFolder.getFilesByName(SPREADSHEET_NAME);
    while (filesInRoot.hasNext()) {
      var fCandidate = filesInRoot.next();
      if (!fCandidate.isTrashed() && fCandidate.getMimeType() === MimeType.GOOGLE_SHEETS) {
        ss = SpreadsheetApp.openById(fCandidate.getId());
        break;
      }
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create(SPREADSHEET_NAME);
    DriveApp.getFileById(ss.getId()).moveTo(rootFolder);
  }
  props.setProperty('KRYPTON_SPREADSHEET_ID', ss.getId());

  ensureSheetWithHeaders_(ss, 'Rekap_Pelayanan', [
    'ID_Internal',
    'Kode_Order',
    'No_LP',
    'Tgl_Pengajuan',
    'Nama_Pemohon',
    'Instansi',
    'No_HP',
    'Email',
    'Jenis_Contoh',
    'Uraian_Contoh',
    'Jml_Sampel',
    'Parameter_Uji',
    'Total_Biaya_Rp',
    'Status_Pengujian',
    'Status_Billing',
    'Kode_Billing_SIMPONI',
    'Metode_Bayar_NTPN',
    'Indeks_IKM',
    'Link_Surat_Permohonan',
    'Link_Billing_SIMPONI',
    'Link_Bukti_Bayar',
    'Link_Sertifikat_LHU',
    'Update_Terakhir'
  ]);

  ensureSheetWithHeaders_(ss, 'DB_Users', [
    'id', 'username', 'role', 'nama_lengkap', 'instansi', 'email', 'no_hp', 'updated_at', 'json_payload'
  ]);

  ensureSheetWithHeaders_(ss, 'DB_Submissions', [
    'id', 'kode_order', 'no_lp', 'pelanggan_id', 'status_pengujian', 'billing_status', 'total_biaya', 'updated_at', 'json_payload'
  ]);

  ensureSheetWithHeaders_(ss, 'DB_Complaints', [
    'id', 'submission_id', 'kode_order', 'no_lp', 'status_penanganan', 'updated_at', 'json_payload'
  ]);

  ensureSheetWithHeaders_(ss, 'DB_Files', [
    'file_id', 'drive_file_id', 'subfolder', 'ref_code', 'file_name', 'mime_type', 'size_bytes', 'drive_view_url', 'uploaded_by', 'uploaded_at'
  ]);

  // Hapus Sheet1 kosong bawaan jika tab KRYPTON sudah lengkap
  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    try { ss.deleteSheet(defaultSheet); } catch (ignore3) {}
  }

  return { rootFolder: rootFolder, ss: ss };
}

function getOrCreateSubfolder_(parentFolder, name) {
  var iter = parentFolder.getFoldersByName(name);
  while (iter.hasNext()) {
    var sub = iter.next();
    if (!sub.isTrashed()) return sub;
  }
  return parentFolder.createFolder(name);
}

function ensureSheetWithHeaders_(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#0f766e')
      .setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureDefaultAdmin_(ss) {
  var usersSheet = ss.getSheetByName('DB_Users');
  var existing = readJsonRecords_(usersSheet, 8);
  var hasAdmin = false;
  for (var i = 0; i < existing.length; i++) {
    if (existing[i] && existing[i].role === 'admin') {
      hasAdmin = true;
      break;
    }
  }
  if (!hasAdmin) {
    var defaultAdmin = {
      id: 'USR_ADMIN_PRIMARY',
      username: 'admin',
      password: 'admin123',
      role: 'admin',
      namaLengkap: 'Administrator Laboratorium BRMP',
      instansi: 'Balai Perakitan dan Pengujian Unggas dan Aneka Ternak (BRMP Unggas)',
      pekerjaan: 'Pengelola Layanan & Bendahara Penerimaan',
      jabatan: 'Administrator & Bendahara PNBP',
      email: 'brmp.unggas@pertanian.go.id',
      noHp: '085888245075',
      alamat: 'Jl. Raya Veteran III No.1, Banjarwaru, Kec. Ciawi, Kab. Bogor, Jawa Barat 16720',
      createdAt: new Date().toISOString()
    };
    saveUserToSheet_(usersSheet, defaultAdmin);
  }
}

function chunkString_(str) {
  var chunks = [];
  for (var i = 0; i < str.length; i += CHUNK_SIZE) {
    chunks.push(str.substring(i, i + CHUNK_SIZE));
  }
  if (chunks.length === 0) chunks.push('');
  return chunks;
}

function saveUserToSheet_(sheet, u) {
  var chunks = chunkString_(JSON.stringify(u));
  var baseCols = [
    String(u.id),
    String(u.username || ''),
    String(u.role || 'pelanggan'),
    String(u.namaLengkap || ''),
    String(u.instansi || ''),
    String(u.email || ''),
    "'" + String(u.noHp || ''),
    new Date().toISOString()
  ];
  upsertRowById_(sheet, String(u.id), baseCols.concat(chunks));
}

function saveSubmissionToSheets_(ss, sub) {
  var subSheet = ss.getSheetByName('DB_Submissions');
  var chunks = chunkString_(JSON.stringify(sub));
  var baseCols = [
    String(sub.id),
    String(sub.kodeOrder || ''),
    String(sub.noLp || '-'),
    String(sub.pelangganId || ''),
    String(sub.statusPengujian || ''),
    String(sub.billingStatus || ''),
    Number(sub.totalBiaya || 0),
    String(sub.updatedAt || new Date().toISOString())
  ];
  upsertRowById_(subSheet, String(sub.id), baseCols.concat(chunks));

  // Perbarui baris ringkasan manusia di Rekap_Pelayanan
  var rekapSheet = ss.getSheetByName('Rekap_Pelayanan');
  var billCode = (sub.activeBilling && sub.activeBilling.kodeBilling) ? ("'" + sub.activeBilling.kodeBilling) : '-';
  var payInfo = '-';
  if (sub.paymentProof) {
    payInfo = (sub.paymentProof.metodeBayar || '') + (sub.paymentProof.ntpn ? (' (NTPN: ' + sub.paymentProof.ntpn + ')') : '');
  }
  var ikmVal = (sub.surveyIkm && sub.surveyIkm.ikmIndex) ? Number(sub.surveyIkm.ikmIndex).toFixed(2) : '-';
  var linkSurat = (sub.suratPermohonan && sub.suratPermohonan.driveViewUrl) ? sub.suratPermohonan.driveViewUrl : '-';
  var linkBilling = (sub.activeBilling && sub.activeBilling.fileBilling && sub.activeBilling.fileBilling.driveViewUrl)
    ? sub.activeBilling.fileBilling.driveViewUrl : '-';
  var linkBukti = (sub.paymentProof && sub.paymentProof.fileBukti && sub.paymentProof.fileBukti.driveViewUrl)
    ? sub.paymentProof.fileBukti.driveViewUrl : '-';
  var linkLhu = (sub.fileLhu && sub.fileLhu.driveViewUrl) ? sub.fileLhu.driveViewUrl : '-';

  upsertRowById_(rekapSheet, String(sub.id), [
    String(sub.id),
    String(sub.kodeOrder || ''),
    String(sub.noLp || '-'),
    String(sub.createdAt || ''),
    String(sub.namaPemohon || ''),
    String(sub.namaInstansi || ''),
    "'" + String(sub.noHp || ''),
    String(sub.email || ''),
    String(sub.jenisContoh || ''),
    String(sub.deskripsiContoh || ''),
    Number(sub.jumlahSampel || 1),
    Array.isArray(sub.parameterLabels) ? sub.parameterLabels.join(', ') : '',
    Number(sub.totalBiaya || 0),
    String(sub.statusPengujian || ''),
    String(sub.billingStatus || ''),
    billCode,
    payInfo,
    ikmVal,
    linkSurat,
    linkBilling,
    linkBukti,
    linkLhu,
    String(sub.updatedAt || new Date().toISOString())
  ]);
}

function saveComplaintToSheet_(sheet, comp) {
  var chunks = chunkString_(JSON.stringify(comp));
  var baseCols = [
    String(comp.id),
    String(comp.submissionId || ''),
    String(comp.kodeOrder || ''),
    String(comp.noLp || '-'),
    String(comp.statusPenanganan || 'Baru'),
    new Date().toISOString()
  ];
  upsertRowById_(sheet, String(comp.id), baseCols.concat(chunks));
}

function upsertRowById_(sheet, id, rowValues) {
  var lastRow = sheet.getLastRow();
  var targetRow = -1;

  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        targetRow = i + 2;
        break;
      }
    }
  }

  if (targetRow === -1) {
    targetRow = lastRow + 1;
  } else {
    var maxCols = Math.max(sheet.getLastColumn(), rowValues.length);
    sheet.getRange(targetRow, 1, 1, maxCols).clearContent();
  }

  sheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);
}

function deleteRowsByColumnValue_(sheet, colIndex1Based, matchVal) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var colVals = sheet.getRange(2, colIndex1Based, lastRow - 1, 1).getValues();
  for (var i = colVals.length - 1; i >= 0; i--) {
    if (String(colVals[i][0]) === String(matchVal)) {
      sheet.deleteRow(i + 2);
    }
  }
}

function readJsonRecords_(sheet, jsonStartZeroIndex) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol <= jsonStartZeroIndex) return [];

  var data = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  var results = [];
  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    var jsonParts = [];
    for (var c = jsonStartZeroIndex; c < row.length; c++) {
      if (row[c] !== '' && row[c] !== null && row[c] !== undefined) {
        jsonParts.push(String(row[c]));
      }
    }
    var rawJson = jsonParts.join('');
    if (!rawJson) continue;
    try {
      results.push(JSON.parse(rawJson));
    } catch (ignoreErr) {}
  }
  return results;
}

function findFileRow_(filesSheet, fileId) {
  if (!fileId) return null;
  var lastRow = filesSheet.getLastRow();
  if (lastRow < 2) return null;
  var rows = filesSheet.getRange(2, 1, lastRow - 1, 8).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === String(fileId)) {
      return {
        fileId: String(rows[i][0]),
        driveFileId: String(rows[i][1]),
        mimeType: String(rows[i][5]),
        driveViewUrl: String(rows[i][7])
      };
    }
  }
  return null;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
