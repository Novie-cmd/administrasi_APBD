import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Realisasi } from '../../types';
import { GoogleSheetSyncModal } from '../common/GoogleSheetSyncModal';
import * as XLSX from 'xlsx';
import { safeDownloadExcel } from '../../utils/downloadHelper';
import {
  extractCode,
  findRowValueByKeys,
  parseNumber,
  parseExcelDate,
  makeRealisasiCompositeKey,
  isCodeEqual,
  parseRealisasiFromExcelData
} from '../../utils/codeUtils';
import {
  FileText,
  Plus,
  Trash2,
  Edit,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Check,
  X,
  FileSpreadsheet,
  Download,
  XCircle,
  FileCheck,
  Sparkles,
  AlertCircle,
  Database,
  CheckSquare
} from 'lucide-react';

interface PreviewRealisasiRow {
  rowNum: number;
  tahun: number;
  kodeProgram: string;
  kodeKegiatan: string;
  kodeSub: string;
  kodeBelanja: string;
  namaBelanja: string;
  noSP2D: string;
  noSPM: string;
  nilai: number;
  uraian: string;
  rekanan: string;
  tanggal: string;
  isValid: boolean;
  status: string;
  validationError?: string;
}

export const InputRealisasiView: React.FC = () => {
  const {
    selectedTahun,
    setSelectedTahun,
    programs,
    kegiatanList,
    subKegiatanList,
    belanjaList,
    rekananList,
    realisasiList,
    anggaranList,
    addRealisasi,
    updateRealisasi,
    deleteRealisasi,
    deleteBatchRealisasi,
    clearRealisasiDatabase,
    clearAnggaranDatabase,
    clearAllDatabase,
    sheetConfig,
    batchImportExcel,
    currentUser
  } = useApp();

  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showClearModal, setShowClearModal] = useState(false);
  const [showClearDbModal, setShowClearDbModal] = useState(false);
  const [alsoClearSheet, setAlsoClearSheet] = useState(false);
  const [showSheetModal, setShowSheetModal] = useState(false);

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);

  // Edit and Delete Modal States
  const [editingRealisasi, setEditingRealisasi] = useState<Realisasi | null>(null);
  const [deletingRealisasi, setDeletingRealisasi] = useState<Realisasi | null>(null);

  // Edit Form State
  const [editNoSP2D, setEditNoSP2D] = useState('');
  const [editNoSPM, setEditNoSPM] = useState('');
  const [editNilai, setEditNilai] = useState<number>(0);
  const [editUraian, setEditUraian] = useState('');
  const [editRekanan, setEditRekanan] = useState('');
  const [editTanggal, setEditTanggal] = useState('');

  // Excel Import States
  const [showImportModal, setShowImportModal] = useState(false);
  const [importedFileName, setImportedFileName] = useState('');
  const [previewData, setPreviewData] = useState<PreviewRealisasiRow[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);

  // Form State
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [kodeProgram, setKodeProgram] = useState(programs[0]?.kodeProgram || '5.01.01');
  const [kodeKegiatan, setKodeKegiatan] = useState(kegiatanList[0]?.kodeKegiatan || '5.01.01.2.01');
  const [kodeSub, setKodeSub] = useState(subKegiatanList[0]?.kodeSub || '5.01.01.2.01.01');
  const [kodeBelanja, setKodeBelanja] = useState(belanjaList[0]?.kodeBelanja || '5.1.02.01.01.0024');
  const [nilai, setNilai] = useState<number>(250000000);
  const [noSP2D, setNoSP2D] = useState(`900/${Math.floor(1000 + Math.random() * 9000)}/SP2D-LS/KESBANG/${selectedTahun}`);
  const [noSPM, setNoSPM] = useState(`900/${Math.floor(1000 + Math.random() * 9000)}/SPM-LS/KESBANG/${selectedTahun}`);
  const [uraian, setUraian] = useState('Pembayaran Kegiatan Operasional BAKESBANGPOLDAGRI NTB');
  const [rekanan, setRekanan] = useState(rekananList[0]?.namaRekanan || 'PT Bank NTB Syariah');
  const [buktiFileName, setBuktiFileName] = useState<string>('');

  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  // Filtered master data based on selected year & cascading parents
  const availablePrograms = programs.filter(p => !p.tahun || Number(p.tahun) === Number(selectedTahun));
  const finalPrograms = availablePrograms.length > 0 ? availablePrograms : programs;

  const filteredKegiatan = kegiatanList.filter(
    k => k.kodeProgram === kodeProgram && (!k.tahun || Number(k.tahun) === Number(selectedTahun))
  );
  const finalKegiatan =
    filteredKegiatan.length > 0
      ? filteredKegiatan
      : kegiatanList.filter(k => k.kodeProgram === kodeProgram);

  const filteredSub = subKegiatanList.filter(
    s => s.kodeKegiatan === kodeKegiatan && (!s.tahun || Number(s.tahun) === Number(selectedTahun))
  );
  const finalSub =
    filteredSub.length > 0
      ? filteredSub
      : subKegiatanList.filter(s => s.kodeKegiatan === kodeKegiatan);

  // Cascade handler when Program changes
  const handleProgramChange = (progCode: string) => {
    setKodeProgram(progCode);
    const matchingKegs = kegiatanList.filter(
      k => k.kodeProgram === progCode && (!k.tahun || Number(k.tahun) === Number(selectedTahun))
    );
    const kegs = matchingKegs.length > 0 ? matchingKegs : kegiatanList.filter(k => k.kodeProgram === progCode);

    if (kegs.length > 0) {
      const firstKeg = kegs[0].kodeKegiatan;
      setKodeKegiatan(firstKeg);
      const matchingSubs = subKegiatanList.filter(
        s => s.kodeKegiatan === firstKeg && (!s.tahun || Number(s.tahun) === Number(selectedTahun))
      );
      const subs = matchingSubs.length > 0 ? matchingSubs : subKegiatanList.filter(s => s.kodeKegiatan === firstKeg);
      if (subs.length > 0) {
        setKodeSub(subs[0].kodeSub);
      } else {
        setKodeSub('');
      }
    } else {
      setKodeKegiatan('');
      setKodeSub('');
    }
  };

  // Cascade handler when Kegiatan changes
  const handleKegiatanChange = (kegCode: string) => {
    setKodeKegiatan(kegCode);
    const matchingSubs = subKegiatanList.filter(
      s => s.kodeKegiatan === kegCode && (!s.tahun || Number(s.tahun) === Number(selectedTahun))
    );
    const subs = matchingSubs.length > 0 ? matchingSubs : subKegiatanList.filter(s => s.kodeKegiatan === kegCode);
    if (subs.length > 0) {
      setKodeSub(subs[0].kodeSub);
    } else {
      setKodeSub('');
    }
  };

  React.useEffect(() => {
    const isProgValid = finalPrograms.some(p => p.kodeProgram === kodeProgram);
    if (!isProgValid && finalPrograms.length > 0) {
      handleProgramChange(finalPrograms[0].kodeProgram);
    } else if (isProgValid) {
      const isKegValid = finalKegiatan.some(k => k.kodeKegiatan === kodeKegiatan);
      if (!isKegValid && finalKegiatan.length > 0) {
        handleKegiatanChange(finalKegiatan[0].kodeKegiatan);
      } else if (!isKegValid) {
        setKodeKegiatan('');
        setKodeSub('');
      } else {
        const isSubValid = finalSub.some(s => s.kodeSub === kodeSub);
        if (!isSubValid && finalSub.length > 0) {
          setKodeSub(finalSub[0].kodeSub);
        } else if (!isSubValid) {
          setKodeSub('');
        }
      }
    }
  }, [selectedTahun, programs, kegiatanList, subKegiatanList]);

  const isReadOnly = currentUser.role === 'Auditor';

  // Open Edit Modal
  const handleOpenEdit = (r: Realisasi) => {
    setEditingRealisasi(r);
    setEditNoSP2D(r.noSP2D);
    setEditNoSPM(r.noSPM || '');
    setEditNilai(r.nilai);
    setEditUraian(r.uraian);
    setEditRekanan(r.rekanan);
    setEditTanggal(r.tanggal);
  };

  // Save Edit Realisasi
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRealisasi) return;

    updateRealisasi(editingRealisasi.id, {
      noSP2D: editNoSP2D,
      noSPM: editNoSPM,
      nilai: editNilai,
      uraian: editUraian,
      rekanan: editRekanan,
      tanggal: editTanggal
    });

    setEditingRealisasi(null);
  };

  // Confirm Delete Realisasi
  const handleConfirmDelete = () => {
    if (!deletingRealisasi) return;
    deleteRealisasi(deletingRealisasi.id);
    setDeletingRealisasi(null);
  };

  // Download Excel Template for Realisasi SP2D
  const handleDownloadTemplate = () => {
    const wb = XLSX.utils.book_new();

    // 1. Sheet Layout Q6-AQ6
    const m6Data2D: any[][] = [
      ['PEMERINTAH PROVINSI NUSA TENGGARA BARAT'],
      ['BADAN KESATUAN BANGSA DAN POLITIK DALAM NEGERI (BAKESBANGPOLDAGRI)'],
      [`TEMPLATE IMPLEMENTASI IMPORT REALISASI SP2D - TAHUN ANGGARAN ${selectedTahun}`],
      ['Format Urutan Kolom: Q6 (Kode Sub) | R6 (Nama Sub) | S6 (Kode Belanja) | T6 (Nama Belanja) | AA6 (Nilai Realisasi) | AP6 (No SP2D) | AQ6 (Tanggal SP2D) | AO6 (No SPM) | Z6 (Uraian) | AD6 (Rekanan) | AE6 (Keterangan)'],
      [''],
      [] // Row 6 (index 5)
    ];

    // Populate Row 6 Header
    m6Data2D[5][0] = 'No';
    m6Data2D[5][1] = 'Tahun';
    m6Data2D[5][16] = 'Kode Sub Kegiatan'; // Col Q (index 16)
    m6Data2D[5][17] = 'Nama Sub Kegiatan'; // Col R (index 17)
    m6Data2D[5][18] = 'Kode Rekening Belanja'; // Col S (index 18)
    m6Data2D[5][19] = 'Nama Rekening Belanja'; // Col T (index 19)
    m6Data2D[5][25] = 'Uraian Transaksi / Pekerjaan'; // Col Z (index 25)
    m6Data2D[5][26] = 'Nilai Realisasi (Rp)'; // Col AA (index 26)
    m6Data2D[5][29] = 'Nama Rekanan / Penyedia'; // Col AD (index 29)
    m6Data2D[5][30] = 'Keterangan Rekanan / Bank / NPWP'; // Col AE (index 30)
    m6Data2D[5][40] = 'Nomor SPM'; // Col AO (index 40)
    m6Data2D[5][41] = 'Nomor SP2D'; // Col AP (index 41)
    m6Data2D[5][42] = 'Tanggal SP2D'; // Col AQ (index 42)

    // Row 7 Sample Data
    const row7: any[] = [];
    row7[0] = 1;
    row7[1] = selectedTahun; // Automatic based on selected year
    row7[16] = '5.01.01.2.01.01';
    row7[17] = 'Penyusunan Dokumen Perencanaan dan Evaluasi Kinerja Perangkat Daerah';
    row7[18] = '5.1.02.01.01.0024';
    row7[19] = 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor';
    row7[25] = 'Pembayaran Pengadaan ATK dan Cetak Laporan Triwulan I BAKESBANGPOLDAGRI';
    row7[26] = 15000000;
    row7[29] = 'CV Cahaya Gemilang';
    row7[30] = 'Bank NTB Syariah - NPWP 01.234.567.8-901.000';
    row7[40] = `900/101/SPM-LS/KESBANG/${selectedTahun}`;
    row7[41] = `900/101/SP2D-LS/KESBANG/${selectedTahun}`;
    row7[42] = `${selectedTahun}-02-10`;
    m6Data2D.push(row7);

    const wsM6 = XLSX.utils.aoa_to_sheet(m6Data2D);
    XLSX.utils.book_append_sheet(wb, wsM6, 'Template_Layout_Realisasi');

    safeDownloadExcel(wb, `Template_Import_Realisasi_Q6_AQ6_NTB_${selectedTahun}.xlsx`);
  };

  // Upload Excel Handler for Realisasi (supports multi-file & all sheets)
  const handleFileUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileListArray: File[] = Array.from(files);
    setImportedFileName(
      fileListArray.length === 1
        ? fileListArray[0].name
        : `${fileListArray.length} File (${fileListArray.map(f => f.name).join(', ')})`
    );
    setImportSuccessMsg(null);
    setImportErrors([]);

    try {
      const existingKeys = new Set(
        realisasiList
          .filter(r => Number(r.tahun) === Number(selectedTahun))
          .map(r =>
            makeRealisasiCompositeKey(r.noSP2D, r.kodeBelanja, r.kodeSub, r.nilai, r.uraian, r.tahun)
          )
      );
      const seenBatchKeys = new Set<string>();
      const parsedRows: PreviewRealisasiRow[] = [];
      const errs: string[] = [];
      let runningRowNum = 0;

      for (let fIdx = 0; fIdx < fileListArray.length; fIdx++) {
        const file = fileListArray[fIdx];
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });

        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          if (!sheet) continue;

          const rows2D: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
          const rowsJson: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

          const parsedResults = parseRealisasiFromExcelData(rows2D, rowsJson, selectedTahun, sheetName);
          if (!parsedResults || parsedResults.length === 0) continue;

          parsedResults.forEach((r) => {
            runningRowNum++;
            const key = makeRealisasiCompositeKey(
              r.noSP2D,
              r.kodeBelanja,
              r.kodeSub,
              r.nilai,
              r.uraian,
              r.tahun || selectedTahun
            );
            const isDup = key ? (existingKeys.has(key) || seenBatchKeys.has(key)) : false;
            if (key) {
              seenBatchKeys.add(key);
            }

            let err = '';
            if (r.nilai <= 0) {
              err = 'Nilai realisasi harus lebih dari 0.';
              errs.push(`File ${file.name} - Baris ${r.rowNum}: Nilai realisasi <= 0.`);
            }

            parsedRows.push({
              rowNum: runningRowNum,
              tahun: r.tahun || selectedTahun,
              kodeProgram: r.kodeProgram,
              kodeKegiatan: r.kodeKegiatan,
              kodeSub: r.kodeSub,
              kodeBelanja: r.kodeBelanja,
              namaBelanja: r.namaBelanja,
              noSP2D: r.noSP2D,
              noSPM: r.noSPM,
              nilai: r.nilai,
              uraian: r.uraian,
              rekanan: r.rekanan,
              tanggal: r.tanggal,
              isValid: r.nilai > 0 && !isDup,
              status: isDup ? 'Duplikat (Dilewati)' : r.nilai > 0 ? 'Data Baru' : 'Nilai Kosong',
              validationError: err || (isDup ? 'Data sudah ada / duplikat dan akan dilewati otomatis.' : '')
            });
          });
        }
      }

      if (parsedRows.length === 0) {
        setImportErrors(['Semua file Excel yang dipilih kosong atau format kolom tidak dikenali.']);
        setPreviewData([]);
        return;
      }

      setPreviewData(parsedRows);
      setImportErrors(errs);
    } catch (err: any) {
      console.error('Failed to parse Excel files:', err);
      setImportErrors([`Gagal membaca file Excel: ${err?.message || 'Format tidak didukung'}`]);
      setPreviewData([]);
    } finally {
      e.target.value = '';
    }
  };

  // Process Realisasi Batch Import
  const handleProcessImportExcel = () => {
    const validRows = previewData.filter(r => r.isValid);
    if (validRows.length === 0) return;

    const res = batchImportExcel(
      validRows.map(r => ({
        tahun: r.tahun,
        kodeProgram: r.kodeProgram,
        kodeKegiatan: r.kodeKegiatan,
        kodeSub: r.kodeSub,
        kodeBelanja: r.kodeBelanja,
        namaBelanja: r.namaBelanja,
        sp2d: r.noSP2D,
        spm: r.noSPM,
        nilai: r.nilai,
        uraian: r.uraian,
        rekanan: r.rekanan,
        tanggal: r.tanggal
      })),
      importedFileName || 'Import_Realisasi_SP2D.xlsx',
      false,
      false // allowDuplicates: skip duplicate rows to prevent doubling
    );

    setImportSuccessMsg(
      res.duplicateCount > 0
        ? `Berhasil mengimpor ${res.successCount} transaksi SP2D baru (${res.duplicateCount} duplikat dilewati otomatis).`
        : `Berhasil mengimpor ${res.successCount} transaksi SP2D.`
    );
    setPreviewData([]);
  };

  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault();
    setWarningMsg(null);

    // Validation 1: Check duplicate SP2D
    const isDup = realisasiList.some(r => r.noSP2D.trim().toLowerCase() === noSP2D.trim().toLowerCase());
    if (isDup) {
      setWarningMsg(`PERINGATAN: Nomor SP2D "${noSP2D}" sudah terdaftar dalam sistem! Mohon periksa kembali.`);
      return;
    }

    // Validation 2: Check remaining budget
    const angObj = anggaranList.find(
      a => isCodeEqual(a.kodeBelanja, kodeBelanja) && (isCodeEqual(a.kodeSub, kodeSub) || !kodeSub) && Number(a.tahun) === Number(selectedTahun)
    ) || anggaranList.find(a => isCodeEqual(a.kodeBelanja, kodeBelanja) && Number(a.tahun) === Number(selectedTahun));
    const paguAkhir = angObj ? angObj.paguAkhir : 0;
    const existingRealSum = realisasiList
      .filter(r => isCodeEqual(r.kodeBelanja, kodeBelanja) && (isCodeEqual(r.kodeSub, kodeSub) || !kodeSub) && Number(r.tahun) === Number(selectedTahun))
      .reduce((s, r) => s + r.nilai, 0);

    if (paguAkhir > 0 && existingRealSum + nilai > paguAkhir) {
      const confirmOver = window.confirm(
        `PERINGATAN: Realisasi (Rp ${(existingRealSum + nilai).toLocaleString('id-ID')}) MELEBIHI PAGU ANGGARAN (Rp ${paguAkhir.toLocaleString('id-ID')}). Apakah Anda yakin tetap ingin menyimpan transaksi ini?`
      );
      if (!confirmOver) return;
    }

    const monthNum = parseExcelDate(tanggal, selectedTahun).month;

    addRealisasi({
      tanggal,
      bulan: monthNum,
      tahun: selectedTahun,
      kodeProgram,
      kodeKegiatan,
      kodeSub,
      kodeBelanja,
      nilai,
      noSP2D,
      noSPM,
      uraian,
      rekanan,
      operator: currentUser.nama,
      buktiUrl: buktiFileName || 'Kwitansi_Lampiran_SP2D.pdf'
    });

    setShowForm(false);
    setNilai(100000000);
    setWarningMsg(null);
  };

  const handleFileUploadSim = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setBuktiFileName(e.target.files[0].name);
    }
  };

  const currentRealisasi = realisasiList.filter(r => Number(r.tahun) === Number(selectedTahun));

  const filteredRealisasi = currentRealisasi.filter(r => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (r.noSP2D || '').toLowerCase().includes(q) ||
      (r.noSPM || '').toLowerCase().includes(q) ||
      (r.kodeBelanja || '').toLowerCase().includes(q) ||
      (r.kodeSub || '').toLowerCase().includes(q) ||
      (r.uraian || '').toLowerCase().includes(q) ||
      (r.rekanan || '').toLowerCase().includes(q) ||
      (r.tanggal || '').toLowerCase().includes(q)
    );
  });

  const allFilteredIds = filteredRealisasi.map(r => r.id);
  const isAllSelected = allFilteredIds.length > 0 && allFilteredIds.every(id => selectedIds.includes(id));
  const isPartiallySelected = allFilteredIds.some(id => selectedIds.includes(id)) && !isAllSelected;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(prev => prev.filter(id => !allFilteredIds.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  const handleToggleSelectRow = (id: string, e?: React.MouseEvent) => {
    if (e && e.stopPropagation) e.stopPropagation();
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    deleteBatchRealisasi(selectedIds);
    setSelectedIds([]);
    setShowBulkDeleteModal(false);
  };

  const totalSelectedNilai = currentRealisasi
    .filter(r => selectedIds.includes(r.id))
    .reduce((sum, r) => sum + (Number(r.nilai) || 0), 0);

  const totalFilteredNilai = filteredRealisasi.reduce((sum, r) => sum + (Number(r.nilai) || 0), 0);
  const totalCurrentNilai = currentRealisasi.reduce((sum, r) => sum + (Number(r.nilai) || 0), 0);
  const approvedCount = currentRealisasi.filter(r => (r.statusValidation || 'Disetujui PPK') === 'Disetujui PPK').length;
  const approvedNilai = currentRealisasi.filter(r => (r.statusValidation || 'Disetujui PPK') === 'Disetujui PPK').reduce((sum, r) => sum + (Number(r.nilai) || 0), 0);
  const pendingCount = currentRealisasi.filter(r => r.statusValidation === 'Draft').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-teal-400" />
            <h1 className="text-xl font-bold text-white">Input Realisasi Keuangan (SP2D)</h1>
          </div>
          <p className="text-xs text-slate-400">
            Pencatatan Realisasi Belanja, Penerbitan SP2D, SPM & Lampiran Bukti SPJ TA {selectedTahun}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowSheetModal(true)}
            className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2.5 text-xs font-bold text-emerald-800 transition shadow-xs cursor-pointer"
            id="btn-open-spreadsheet-sync"
            title="Kirim / Tarik Data Google Spreadsheet"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Google Spreadsheet Sync</span>
          </button>

          <button
            onClick={() => {
              if (isReadOnly) {
                alert('Peran Auditor hanya memiliki izin lihat (Read-Only). Masuk sebagai Administrator/Operator untuk mengosongkan transaksi.');
                return;
              }
              setShowClearModal(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3.5 py-2.5 text-xs font-bold text-rose-700 transition shadow-xs cursor-pointer"
            id="btn-clear-db-realisasi"
            title="Kosongkan Seluruh Data Transaksi Realisasi SP2D"
          >
            <Trash2 className="h-4 w-4 text-rose-600" />
            <span>Kosongkan Transaksi</span>
          </button>

          <button
            onClick={() => {
              if (isReadOnly) {
                alert('Peran Auditor hanya memiliki izin lihat (Read-Only). Masuk sebagai Administrator/Operator untuk mengosongkan database.');
                return;
              }
              setShowClearDbModal(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-100 hover:bg-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-800 transition shadow-xs cursor-pointer"
            id="btn-clear-all-database-realisasi"
            title="Kosongkan Seluruh Database Transaksi (Realisasi & Pagu)"
          >
            <Database className="h-4 w-4 text-rose-600" />
            <span>Kosongkan Database</span>
          </button>

          {!isReadOnly && (
            <>
              <button
                onClick={() => {
                  setShowImportModal(true);
                  setImportSuccessMsg(null);
                  setImportErrors([]);
                  setPreviewData([]);
                  setImportedFileName('');
                }}
                className="flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-500 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-teal-900/20 transition cursor-pointer"
                id="btn-import-excel-realisasi"
                title="Import Realisasi SP2D dari File Excel"
              >
                <FileSpreadsheet className="h-4 w-4 text-white" />
                <span className="text-white font-bold">Import File Excel</span>
              </button>

              <button
                onClick={() => setShowForm(!showForm)}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-950/30 transition cursor-pointer"
                id="btn-toggle-add-realisasi"
                title="Input Transaksi Realisasi SP2D Manual"
              >
                <Plus className="h-4 w-4 text-white" />
                <span className="text-white font-bold">Input Transaksi Realisasi</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary Cards Total Realisasi */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 border-l-4 border-l-teal-500 shadow">
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-400">Total Realisasi SP2D (TA {selectedTahun})</span>
          <div className="mt-1 text-base font-black text-white font-mono">Rp {totalCurrentNilai.toLocaleString('id-ID')}</div>
          <div className="mt-1 text-[11px] text-slate-400">{currentRealisasi.length} Dokumen SP2D Tercatat</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 border-l-4 border-l-emerald-500 shadow">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Disetujui PPK</span>
          <div className="mt-1 text-base font-black text-emerald-300 font-mono">Rp {approvedNilai.toLocaleString('id-ID')}</div>
          <div className="mt-1 text-[11px] text-slate-400">{approvedCount} Dokumen Sah</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 border-l-4 border-l-amber-500 shadow">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Draft / Menunggu Verifikasi</span>
          <div className="mt-1 text-base font-black text-amber-300">{pendingCount} Dokumen</div>
          <div className="mt-1 text-[11px] text-slate-400">Menunggu Verifikasi PPK</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 border-l-4 border-l-sky-500 shadow">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">Jumlah Tampil (Filter)</span>
          <div className="mt-1 text-base font-black text-sky-300 font-mono">Rp {totalFilteredNilai.toLocaleString('id-ID')}</div>
          <div className="mt-1 text-[11px] text-slate-400">{filteredRealisasi.length} Transaksi SP2D</div>
        </div>
      </div>

      {/* INPUT FORM */}
      {showForm && (
        <form onSubmit={handleSimpan} className="rounded-2xl border border-teal-600/40 bg-slate-900 p-6 shadow-2xl space-y-4">
          <h2 className="text-sm font-bold text-teal-300 border-b border-slate-800 pb-2">
            Formulir Transaksi Realisasi Keuangan
          </h2>

          {warningMsg && (
            <div className="rounded-xl border border-rose-800 bg-rose-950/60 p-3 text-xs font-semibold text-rose-200 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              <span>{warningMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="text-xs font-bold text-slate-300">Tanggal SP2D:</label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={e => setTanggal(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300">Nomor SP2D:</label>
              <input
                type="text"
                required
                value={noSP2D}
                onChange={e => setNoSP2D(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs font-mono font-bold text-teal-300"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300">Nomor SPM:</label>
              <input
                type="text"
                required
                value={noSPM}
                onChange={e => setNoSPM(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs font-mono text-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-[#17324D]">Program:</label>
              <select
                value={kodeProgram}
                onChange={e => handleProgramChange(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFE6EF] bg-[#FFFFFF] p-2.5 text-xs text-[#17324D] font-medium focus:border-[#079669] focus:outline-none cursor-pointer"
              >
                {finalPrograms.map(p => (
                  <option key={`${p.tahun}_${p.kodeProgram}`} value={p.kodeProgram} className="text-[#17324D] bg-[#FFFFFF]">
                    {p.kodeProgram} - {p.namaProgram}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#17324D]">Kegiatan:</label>
              <select
                value={kodeKegiatan}
                onChange={e => handleKegiatanChange(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFE6EF] bg-[#FFFFFF] p-2.5 text-xs text-[#17324D] font-medium focus:border-[#079669] focus:outline-none cursor-pointer"
                disabled={finalKegiatan.length === 0}
              >
                {finalKegiatan.length === 0 ? (
                  <option value="" className="text-[#64748B] bg-[#FFFFFF]">-- Tidak Ada Kegiatan --</option>
                ) : (
                  finalKegiatan.map(k => (
                    <option key={`${k.tahun}_${k.kodeKegiatan}`} value={k.kodeKegiatan} className="text-[#17324D] bg-[#FFFFFF]">
                      {k.kodeKegiatan} - {k.namaKegiatan}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#17324D]">Sub Kegiatan:</label>
              <select
                value={kodeSub}
                onChange={e => setKodeSub(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFE6EF] bg-[#FFFFFF] p-2.5 text-xs text-[#17324D] font-medium focus:border-[#079669] focus:outline-none cursor-pointer"
                disabled={finalSub.length === 0}
              >
                {finalSub.length === 0 ? (
                  <option value="" className="text-[#64748B] bg-[#FFFFFF]">-- Tidak Ada Sub Kegiatan --</option>
                ) : (
                  finalSub.map(s => (
                    <option key={`${s.tahun}_${s.kodeSub}`} value={s.kodeSub} className="text-[#17324D] bg-[#FFFFFF]">
                      {s.kodeSub} - {s.namaSub}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#17324D]">Rekening Belanja:</label>
              <select
                value={kodeBelanja}
                onChange={e => setKodeBelanja(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFE6EF] bg-[#FFFFFF] p-2.5 text-xs text-[#17324D] font-medium focus:border-[#079669] focus:outline-none cursor-pointer"
              >
                {belanjaList.map(b => (
                  <option key={b.kodeBelanja} value={b.kodeBelanja} className="text-[#17324D] bg-[#FFFFFF]">
                    {b.kodeBelanja} - {b.namaBelanja}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-[#17324D]">Nilai Realisasi SP2D (Rp):</label>
              <input
                type="number"
                required
                min={1}
                value={nilai}
                onChange={e => setNilai(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#DFE6EF] bg-[#FFFFFF] p-2.5 text-xs font-mono font-bold text-[#079669] focus:border-[#079669] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#17324D]">Penyedia / Rekanan / Penerima:</label>
              <select
                value={rekanan}
                onChange={e => setRekanan(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFE6EF] bg-[#FFFFFF] p-2.5 text-xs text-[#17324D] font-medium focus:border-[#079669] focus:outline-none cursor-pointer"
              >
                {rekananList.map(r => (
                  <option key={r.id} value={r.namaRekanan} className="text-[#17324D] bg-[#FFFFFF]">
                    {r.namaRekanan} ({r.bank})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300">Uraian / Keterangan Transaksi:</label>
            <textarea
              required
              rows={2}
              value={uraian}
              onChange={e => setUraian(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-white focus:outline-none"
            />
          </div>

          {/* Upload Bukti */}
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950 p-4 text-center">
            {buktiFileName ? (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-teal-950/40 border border-teal-500/40 text-left">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-teal-500/20 text-teal-300 shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{buktiFileName}</p>
                    <p className="text-[11px] text-teal-300">File bukti lampiran SPJ siap disimpan</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="cursor-pointer rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-[11px] font-semibold text-slate-300 transition">
                    <span>Ganti File</span>
                    <input
                      type="file"
                      id="file-upload-bukti-input-replace"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={handleFileUploadSim}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setBuktiFileName('');
                      const fileInput = document.getElementById('file-upload-bukti-input') as HTMLInputElement;
                      if (fileInput) fileInput.value = '';
                      const replaceInput = document.getElementById('file-upload-bukti-input-replace') as HTMLInputElement;
                      if (replaceInput) replaceInput.value = '';
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 px-3 py-1.5 text-[11px] font-bold text-rose-300 border border-rose-800/60 transition"
                    title="Hapus file bukti terpilih"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus File Terpilih</span>
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <Upload className="mx-auto h-6 w-6 text-slate-400" />
                <label className="mt-2 block text-xs font-bold text-teal-400 cursor-pointer hover:text-teal-300 transition">
                  <span>Klik Upload File Bukti Kuitansi / SPJ (PDF/JPG)</span>
                  <input
                    id="file-upload-bukti-input"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={handleFileUploadSim}
                    className="hidden"
                  />
                </label>
                <p className="text-[10px] text-slate-500 mt-1">Mendukung format PDF, PNG, atau JPG</p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-500 shadow-md"
            >
              Simpan Realisasi & Kirim ke PPK
            </button>
          </div>
        </form>
      )}

      {/* TABLE REALISASI */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden shadow-xl">
        {/* Table Toolbar */}
        <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Daftar Transaksi Realisasi SP2D ({filteredRealisasi.length} Data)
            </h3>
            {selectedIds.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[11px] font-bold animate-pulse">
                <CheckSquare className="h-3.5 w-3.5" />
                <span>{selectedIds.length} Dipilih</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-md transition shrink-0 animate-fadeIn"
                title="Hapus semua data SP2D yang dipilih"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Terpilih ({selectedIds.length})</span>
              </button>
            )}

            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Cari SP2D, Uraian, Rekanan..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Bulk Selection Notification & Action Strip */}
        <div className={`px-4 py-2.5 border-b text-xs flex flex-wrap items-center justify-between gap-3 transition-colors ${
          selectedIds.length > 0
            ? 'bg-gradient-to-r from-teal-950/95 via-slate-900 to-rose-950/80 border-teal-500/50 text-white shadow-inner animate-fadeIn'
            : 'bg-slate-950/60 border-slate-800 text-slate-400'
        }`}>
          {selectedIds.length > 0 ? (
            <>
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-500/20 text-teal-300">
                  <CheckSquare className="h-4 w-4" />
                </span>
                <span className="font-bold text-teal-200">
                  {selectedIds.length} transaksi SP2D terpilih
                </span>
                <span className="hidden md:inline text-slate-500">|</span>
                <span className="hidden md:inline text-emerald-400 font-mono font-bold">
                  Total Nilai: Rp {totalSelectedNilai.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                >
                  Batal Pilih
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkDeleteModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus {selectedIds.length} Data Terpilih</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-[11px] text-teal-300/80">
              <CheckSquare className="h-4 w-4 text-teal-400 shrink-0" />
              <span>
                <strong className="text-teal-300">Fitur Checklist Aktif:</strong> Centang kotak pada kolom <strong>PILIH</strong> untuk menandai beberapa transaksi, lalu klik tombol <em>Hapus Terpilih</em>.
              </span>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-300 font-bold uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-3 py-3 text-center w-12 bg-slate-900/90 border-r border-slate-800">
                  <div className="flex flex-col items-center justify-center gap-1">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={el => {
                        if (el) el.indeterminate = isPartiallySelected;
                      }}
                      onChange={handleToggleSelectAll}
                      className="h-4 w-4 rounded border-2 border-teal-400 bg-slate-950 text-teal-500 focus:ring-2 focus:ring-teal-400 cursor-pointer accent-teal-500 shadow"
                      title={isAllSelected ? "Batal pilih semua" : "Pilih semua data SP2D"}
                    />
                    <span className="text-[9px] font-extrabold text-teal-300 tracking-wider">PILIH</span>
                  </div>
                </th>
                <th className="px-3 py-3 text-center w-12">No.</th>
                <th className="px-4 py-3">No. SP2D</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Kode Belanja</th>
                <th className="px-4 py-3">Uraian Transaksi</th>
                <th className="px-4 py-3 text-right">Nilai Realisasi (Rp)</th>
                <th className="px-4 py-3">Penyedia / Rekanan</th>
                <th className="px-4 py-3">Status PPK</th>
                {!isReadOnly && <th className="px-4 py-3 text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {filteredRealisasi.length === 0 ? (
                <tr>
                  <td colSpan={isReadOnly ? 9 : 10} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="h-12 w-12 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-400">
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <div className="text-sm font-bold text-white">
                        Belum ada transaksi realisasi pada TA {selectedTahun}
                      </div>
                      {realisasiList.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-xs text-amber-300">
                            Ditemukan {realisasiList.length} total transaksi di sistem pada tahun anggaran lain:
                          </p>
                          <div className="flex items-center justify-center gap-2 flex-wrap">
                            {Array.from(new Set(realisasiList.map(r => r.tahun))).map(th => (
                              <button
                                key={th}
                                onClick={() => setSelectedTahun(Number(th))}
                                className="rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow transition"
                              >
                                Beralih ke TA {th} ({realisasiList.filter(r => Number(r.tahun) === Number(th)).length} Data)
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 max-w-sm">
                          Silakan klik tombol <strong>Input Transaksi Realisasi</strong> atau <strong>Import File Excel</strong> untuk mulai memasukkan data SP2D.
                        </p>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRealisasi.map((r, idx) => {
                  const isChecked = selectedIds.includes(r.id);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => handleToggleSelectRow(r.id)}
                      className={`transition cursor-pointer select-none ${
                        isChecked
                          ? 'bg-teal-950/40 hover:bg-teal-950/60 text-white'
                          : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="px-3 py-3 text-center border-r border-slate-800/80 bg-slate-900/30" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={e => handleToggleSelectRow(r.id, e as any)}
                            className="h-4 w-4 rounded border-2 border-teal-400 bg-slate-950 text-teal-500 focus:ring-2 focus:ring-teal-400 cursor-pointer accent-teal-500 shadow"
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-teal-300">{r.noSP2D || '-'}</td>
                      <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{r.tanggal || '-'}</td>
                      <td className="px-4 py-3 font-mono text-emerald-400">{r.kodeBelanja || '-'}</td>
                      <td className="px-4 py-3 font-medium text-white max-w-xs">{r.uraian || '-'}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">
                        Rp {(Number(r.nilai) || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-slate-300">{r.rekanan || '-'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            r.statusValidation === 'Disetujui PPK'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                              : r.statusValidation === 'Ditolak'
                              ? 'bg-rose-950 text-rose-300 border border-rose-700'
                              : 'bg-amber-950 text-amber-300 border border-amber-700'
                          }`}
                        >
                          {r.statusValidation || 'Disetujui PPK'}
                        </span>
                      </td>
                      {!isReadOnly && (
                        <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleOpenEdit(r)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-amber-400 transition"
                              title="Edit Transaksi SP2D"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setDeletingRealisasi(r)}
                              className="rounded p-1 text-slate-400 hover:bg-rose-950 hover:text-rose-400 transition"
                              title="Hapus Data"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredRealisasi.length > 0 && (
              <tfoot className="bg-slate-950 font-bold border-t-2 border-slate-700 text-white">
                <tr>
                  <td colSpan={6} className="px-4 py-3.5 text-right font-extrabold uppercase text-xs tracking-wider bg-slate-950">
                    <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end gap-2">
                      <span className="text-teal-300 flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-teal-400" />
                        JUMLAH TOTAL REALISASI (SP2D):
                      </span>
                      <span className="text-[11px] font-normal text-slate-400">
                        ({filteredRealisasi.length} transaksi)
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-black text-sm text-emerald-300 whitespace-nowrap bg-emerald-950/40 border-x border-emerald-900/50 shadow-inner">
                    Rp {totalFilteredNilai.toLocaleString('id-ID')}
                  </td>
                  <td colSpan={isReadOnly ? 2 : 3} className="px-4 py-3.5 text-xs text-slate-400 bg-slate-950">
                    {selectedIds.length > 0 ? (
                      <span className="text-teal-300 text-[11px] font-semibold">
                        Terpilih: {selectedIds.length} data (Rp {totalSelectedNilai.toLocaleString('id-ID')})
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        Total serapan dana SP2D TA {selectedTahun}
                      </span>
                    )}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* EDIT REALISASI MODAL */}
      {editingRealisasi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit className="h-5 w-5 text-amber-400" />
                <h3 className="text-sm font-bold text-white">Edit Transaksi Realisasi (SP2D)</h3>
              </div>
              <button
                onClick={() => setEditingRealisasi(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block font-mono font-bold text-[11px]">{editingRealisasi.kodeBelanja}</span>
                <span className="text-white font-semibold block mt-0.5">{editingRealisasi.namaBelanja}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">No SP2D:</label>
                  <input
                    type="text"
                    required
                    value={editNoSP2D}
                    onChange={e => setEditNoSP2D(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-teal-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-bold block mb-1">No SPM:</label>
                  <input
                    type="text"
                    value={editNoSPM}
                    onChange={e => setEditNoSPM(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Tanggal Transaksi:</label>
                  <input
                    type="date"
                    required
                    value={editTanggal}
                    onChange={e => setEditTanggal(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Nilai Realisasi (Rp):</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editNilai}
                    onChange={e => setEditNilai(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs font-mono font-bold text-emerald-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-[#17324D] font-bold block mb-1">Penyedia / Rekanan:</label>
                <select
                  value={editRekanan}
                  onChange={e => setEditRekanan(e.target.value)}
                  className="w-full rounded-xl border border-[#DFE6EF] bg-[#FFFFFF] p-2.5 text-xs text-[#17324D] font-medium focus:border-[#079669] focus:outline-none cursor-pointer"
                >
                  {rekananList.map(r => (
                    <option key={r.id} value={r.namaRekanan} className="text-[#17324D] bg-[#FFFFFF]">
                      {r.namaRekanan} ({r.bank})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-bold block mb-1">Uraian Transaksi:</label>
                <textarea
                  required
                  rows={2}
                  value={editUraian}
                  onChange={e => setEditUraian(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-2.5 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingRealisasi(null)}
                  className="rounded-xl bg-slate-800 px-4 py-2 font-bold text-slate-300 hover:bg-slate-700 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-teal-600 hover:bg-teal-500 px-5 py-2 font-bold text-white transition shadow-md"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingRealisasi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md rounded-3xl border border-rose-800/50 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2 rounded-xl bg-rose-950 border border-rose-800/60">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Konfirmasi Hapus Realisasi SP2D</h3>
                <p className="text-xs text-slate-400">Tindakan ini tidak dapat dibatalkan.</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs space-y-1">
              <div className="text-teal-300 font-mono font-bold">{deletingRealisasi.noSP2D}</div>
              <div className="text-white font-semibold">{deletingRealisasi.uraian}</div>
              <div className="text-emerald-400 font-mono font-bold">Nilai: Rp {deletingRealisasi.nilai.toLocaleString('id-ID')}</div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingRealisasi(null)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs font-bold text-slate-300 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 hover:bg-rose-500 px-5 py-2.5 text-xs font-bold text-white transition shadow-md"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK DELETE REALISASI CONFIRMATION MODAL */}
      {showBulkDeleteModal && selectedIds.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md rounded-3xl border border-rose-800/60 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 rounded-2xl bg-rose-950 border border-rose-800/80">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Hapus Data Realisasi Terpilih</h3>
                <p className="text-xs text-slate-400">Tindakan ini akan menghapus {selectedIds.length} data secara permanen.</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs space-y-2">
              <div className="flex justify-between text-slate-300">
                <span>Total Data Terpilih:</span>
                <span className="font-bold text-teal-300">{selectedIds.length} Transaksi SP2D</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Total Nilai Realisasi:</span>
                <span className="font-mono font-bold text-emerald-400">
                  Rp {totalSelectedNilai.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-800 text-[11px] text-rose-300 leading-relaxed">
                * Seluruh data yang dipilih akan dihapus secara serentak dari database dan tidak dapat dikembalikan.
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs font-bold text-slate-300 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-5 py-2.5 text-xs font-bold text-white transition shadow-md"
              >
                <Trash2 className="h-4 w-4" />
                <span>Hapus {selectedIds.length} Data</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IMPORT EXCEL MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-3xl rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Import Transaksi Realisasi (SP2D) dari Excel</h3>
                  <p className="text-xs text-slate-400">
                    Upload file spreadsheet (.xlsx/.xls) berisi transaksi SP2D TA {selectedTahun}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            {/* Success Banner */}
            {importSuccessMsg && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-xs font-semibold text-emerald-300 flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <span>{importSuccessMsg}</span>
              </div>
            )}

            {/* Error Banner */}
            {importErrors.length > 0 && (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-3.5 text-xs text-rose-300 space-y-1">
                <div className="font-bold flex items-center gap-2 text-rose-400">
                  <AlertCircle className="h-4 w-4" /> Ada kesalahan pada data Excel:
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] text-rose-300/90 max-h-24 overflow-y-auto">
                  {importErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Template Download & Upload Dropzone */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-2 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-200 block">1. Unduh Format Template</span>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Gunakan template standar dengan kolom: Tahun, Kode Program, Kode Kegiatan, Kode Sub, Kode Belanja, No SP2D, No SPM, Nilai Realisasi, Uraian, Penyedia/Rekanan, Tanggal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="flex items-center justify-center gap-2 w-full rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-teal-300 border border-slate-700 py-2.5 transition"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Template Excel</span>
                </button>
              </div>

              <div className="rounded-2xl border border-dashed border-teal-600/50 bg-teal-950/20 hover:bg-teal-950/30 p-4 flex flex-col items-center justify-center text-center transition">
                <Upload className="h-8 w-8 text-teal-400 mb-2" />
                <span className="text-xs font-bold text-slate-200">2. Upload File Excel Realisasi</span>
                <p className="text-[11px] text-slate-400 mt-0.5">Pilih file .xlsx atau .xls dari komputer Anda</p>
                <label className="mt-3 cursor-pointer rounded-xl bg-teal-600 hover:bg-teal-500 px-4 py-2 text-xs font-bold text-white shadow-md transition inline-flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Pilih File Excel (Bisa Multi-File)</span>
                  <input
                    type="file"
                    multiple
                    accept=".xlsx, .xls, .csv"
                    onChange={handleFileUploadExcel}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Selected File Badge with Delete/Reset button */}
            {(importedFileName || previewData.length > 0) && (
              <div className="flex items-center justify-between p-3 rounded-2xl bg-teal-950/30 border border-teal-500/40 text-xs animate-fadeIn">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-1.5 rounded-lg bg-teal-500/20 text-teal-300 shrink-0">
                    <FileSpreadsheet className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-white truncate block">
                      {importedFileName || 'File Spreadsheet Terpilih'}
                    </span>
                    <span className="text-[11px] text-teal-300">
                      {previewData.length} baris data terbaca ({previewData.filter(r => r.isValid).length} data valid siap diimpor)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImportedFileName('');
                    setPreviewData([]);
                    setImportErrors([]);
                    setImportSuccessMsg(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/60 font-bold text-xs transition shrink-0 ml-2 shadow-sm"
                  title="Hapus file Excel yang dipilih"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus File Terpilih</span>
                </button>
              </div>
            )}

            {/* Preview Data Table */}
            {previewData.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-teal-300 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" /> Pratinjau Data Parsed ({previewData.length} baris)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {previewData.filter(r => r.isValid).length} data valid siap diimpor
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto border border-slate-800 rounded-2xl bg-slate-950 text-xs scrollbar-none">
                  <table className="w-full text-left">
                    <thead className="bg-slate-900 text-slate-300 font-bold sticky top-0 border-b border-slate-800">
                      <tr>
                        <th className="px-3 py-2">No</th>
                        <th className="px-3 py-2">No SP2D</th>
                        <th className="px-3 py-2">Uraian Transaksi</th>
                        <th className="px-3 py-2 text-right">Nilai SP2D</th>
                        <th className="px-3 py-2">Rekanan</th>
                        <th className="px-3 py-2 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-300">
                      {previewData.slice(0, 15).map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-900/50">
                          <td className="px-3 py-2 font-mono text-slate-500">{row.rowNum}</td>
                          <td className="px-3 py-2 font-mono text-teal-300 font-bold">{row.noSP2D || '-'}</td>
                          <td className="px-3 py-2 text-white max-w-xs truncate">{row.uraian}</td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-emerald-400">Rp {row.nilai.toLocaleString('id-ID')}</td>
                          <td className="px-3 py-2 text-slate-300 truncate max-w-[120px]">{row.rekanan}</td>
                          <td className="px-3 py-2 text-center">
                            {row.isValid ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-950 text-teal-300 border border-teal-800">
                                {row.status}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800" title={row.validationError}>
                                {row.status}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {previewData.length > 15 && (
                    <div className="p-2 text-center text-[11px] text-slate-400 border-t border-slate-800 bg-slate-900">
                      ... dan {previewData.length - 15} baris data lainnya
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs font-bold text-slate-300 transition"
              >
                Tutup
              </button>

              <button
                type="button"
                disabled={previewData.filter(r => r.isValid).length === 0}
                onClick={handleProcessImportExcel}
                className="flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-teal-950/50 transition"
              >
                <FileCheck className="h-4 w-4" />
                <span>Proses Import {previewData.filter(r => r.isValid).length} Data Realisasi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLEAR DATABASE CONFIRMATION MODAL */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md rounded-3xl border border-rose-800/60 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-3 rounded-2xl bg-rose-950 border border-rose-800/80">
                <AlertCircle className="h-7 w-7 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Kosongkan Database Realisasi (SP2D)</h3>
                <p className="text-xs text-slate-400">Pilih skop penghapusan data Transaksi SP2D.</p>
              </div>
            </div>

            <div className="rounded-xl bg-rose-950/30 border border-rose-900/50 p-3 text-xs text-rose-200 leading-relaxed space-y-1">
              <p className="font-bold text-rose-300">Peringatan Penting!</p>
              <p>
                Tindakan ini akan menghapus seluruh data transaksi Realisasi SP2D dari database.
                Data yang terhapus tidak dapat dikembalikan.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  clearRealisasiDatabase(selectedTahun);
                  setShowClearModal(false);
                }}
                className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 p-3 text-xs font-bold text-white transition flex items-center justify-between shadow-md"
              >
                <span>Hapus Data Tahun Anggaran {selectedTahun} Saja</span>
                <Trash2 className="h-4 w-4" />
              </button>

              <button
                onClick={() => {
                  clearRealisasiDatabase();
                  setShowClearModal(false);
                }}
                className="w-full rounded-xl bg-slate-800 hover:bg-rose-950 hover:text-rose-300 border border-slate-700 hover:border-rose-800 p-3 text-xs font-bold text-slate-300 transition flex items-center justify-between"
              >
                <span>Hapus Seluruh Data Realisasi (Semua Tahun)</span>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-bold text-slate-300 transition"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLEAR DATABASE (REALISASI & PAGU) CONFIRMATION MODAL */}
      {showClearDbModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-rose-900/80 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3 text-rose-400">
              <div className="p-3 rounded-2xl bg-rose-950 border border-rose-800/80">
                <Database className="h-7 w-7 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Kosongkan Seluruh Database Transaksi</h3>
                <p className="text-xs text-slate-400">Pembersihan Total Realisasi SP2D & Pagu Anggaran</p>
              </div>
            </div>

            <div className="rounded-xl bg-rose-950/30 border border-rose-900/50 p-3 text-xs text-rose-200 leading-relaxed space-y-1">
              <p className="font-bold text-rose-300">Peringatan Penting!</p>
              <p>
                Tindakan ini akan mengosongkan seluruh database transaksi (Realisasi SP2D dan Pagu Anggaran) dari sistem. Data lokal dan Cloud akan dibersihkan.
              </p>
              {sheetConfig.webAppUrl && (
                <label className="flex items-center gap-2 rounded-lg bg-slate-950/80 border border-slate-800 p-2 text-xs text-slate-300 cursor-pointer hover:border-slate-700 mt-2">
                  <input
                    type="checkbox"
                    checked={alsoClearSheet}
                    onChange={e => setAlsoClearSheet(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-rose-500 focus:ring-rose-500"
                  />
                  <span>Sekaligus kosongkan data di Google Spreadsheet yang terhubung</span>
                </label>
              )}
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  clearRealisasiDatabase(selectedTahun);
                  clearAnggaranDatabase(selectedTahun);
                  if (alsoClearSheet && sheetConfig.webAppUrl) {
                    try {
                      await clearAllDatabase(false, true);
                    } catch (e) {
                      console.error(e);
                    }
                  }
                  setShowClearDbModal(false);
                  alert(`Berhasil mengosongkan transaksi Realisasi & Pagu Anggaran TA ${selectedTahun}.`);
                }}
                className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 p-3 text-xs font-bold text-white transition flex items-center justify-between shadow-md"
              >
                <span>Kosongkan Database TA {selectedTahun} Saja (Realisasi & Pagu)</span>
                <Trash2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={async () => {
                  await clearAllDatabase(false, alsoClearSheet);
                  setShowClearDbModal(false);
                  alert('Berhasil mengosongkan SELURUH database transaksi (Realisasi & Pagu) semua Tahun Anggaran.');
                }}
                className="w-full rounded-xl bg-red-800 hover:bg-red-700 border border-red-700 p-3 text-xs font-bold text-white transition flex items-center justify-between shadow-md"
              >
                <span>Kosongkan TOTAL Database Transaksi (Semua Tahun)</span>
                <Database className="h-4 w-4" />
              </button>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowClearDbModal(false)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-bold text-slate-300 transition"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Spreadsheet Sync Modal */}
      <GoogleSheetSyncModal
        isOpen={showSheetModal}
        onClose={() => setShowSheetModal(false)}
      />
    </div>
  );
};
