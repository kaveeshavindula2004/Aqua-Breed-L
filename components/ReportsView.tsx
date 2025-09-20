import React, { useState } from 'react';
import { BreedingRecord, Fish } from '../App';
import { PrintIcon } from './Icons';

declare const html2pdf: any;

interface ReportData {
    startDate: string;
    endDate: string;
    totalBreedings: number;
    successfulBreedings: number;
    unsuccessfulBreedings: number;
    successRate: string;
    totalFryCount: number;
    survivedFry: number;
    survivalRate: string;
    avgTimeToLay: string;
    avgIncubationTime: string;
    includedRecords: BreedingRecord[];
}

const StatDisplay: React.FC<{ label: string, value: string | number, large?: boolean }> = ({ label, value, large = false }) => (
    <div className="bg-gray-100 dark:bg-slate-900/50 p-4 rounded-lg text-center">
        <p className={`font-bold ${large ? 'text-3xl' : 'text-2xl'}`}>{value}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{label}</p>
    </div>
);

const ReportsView: React.FC<{ breedingRecords: BreedingRecord[], fishStock: Fish[] }> = ({ breedingRecords, fishStock }) => {
    const today = new Date().toISOString().split('T')[0];
    const aMonthAgo = new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0];
    
    const [startDate, setStartDate] = useState(aMonthAgo);
    const [endDate, setEndDate] = useState(today);
    const [report, setReport] = useState<ReportData | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    const handleGenerateReport = () => {
        setIsGenerating(true);
        // Use a timeout to allow the UI to update to show the loading state
        setTimeout(() => {
            const start = new Date(startDate);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999); // Include the whole end day

            const relevantRecords = breedingRecords.filter(r => {
                const pairingDate = new Date(r.pairingDate);
                return pairingDate >= start && pairingDate <= end;
            });

            const successful = relevantRecords.filter(r => r.status === 'Successful');
            const unsuccessful = relevantRecords.filter(r => r.status === 'Unsuccessful');
            const successRate = relevantRecords.length > 0 && (successful.length + unsuccessful.length) > 0 ? ((successful.length / (successful.length + unsuccessful.length)) * 100).toFixed(1) + '%' : 'N/A';

            let totalFryCount = 0;
            let survivedFry = 0;
            successful.forEach(rec => {
                const initialCount = rec.fryCount || 0;
                if (initialCount > 0) {
                    totalFryCount += initialCount;
                    const fryFromBreeding = fishStock.filter(f => f.breedingId === rec.id && (f.status === 'Active' || f.status === 'Sold'));
                    survivedFry += fryFromBreeding.length;
                }
            });
            const survivalRate = totalFryCount > 0 ? ((survivedFry / totalFryCount) * 100).toFixed(1) + '%' : 'N/A';

            let totalTimeToLay = 0, layCount = 0;
            let totalIncubationTime = 0, incubationCount = 0;
            
            relevantRecords.forEach(r => {
                if(r.pairingDate && r.eggsLaidDate) {
                    const diff = new Date(r.eggsLaidDate).getTime() - new Date(r.pairingDate).getTime();
                    totalTimeToLay += diff / (1000 * 3600 * 24);
                    layCount++;
                }
                if(r.eggsLaidDate && r.hatchDate) {
                    const diff = new Date(r.hatchDate).getTime() - new Date(r.eggsLaidDate).getTime();
                    totalIncubationTime += diff / (1000 * 3600 * 24);
                    incubationCount++;
                }
            });
            
            const avgTimeToLay = layCount > 0 ? (totalTimeToLay / layCount).toFixed(1) + ' days' : 'N/A';
            const avgIncubationTime = incubationCount > 0 ? (totalIncubationTime / incubationCount).toFixed(1) + ' days' : 'N/A';

            setReport({
                startDate,
                endDate,
                totalBreedings: relevantRecords.length,
                successfulBreedings: successful.length,
                unsuccessfulBreedings: unsuccessful.length,
                successRate,
                totalFryCount,
                survivedFry,
                survivalRate,
                avgTimeToLay,
                avgIncubationTime,
                includedRecords: relevantRecords,
            });
            setIsGenerating(false);
        }, 50); // Small delay for UX
    };
    
    const handleExportPdf = () => {
        const element = document.getElementById('report-content');
        if (element) {
            const options = {
                margin: 0.5,
                filename: `breeding_report_${startDate}_to_${endDate}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
            };
            html2pdf().from(element).set(options).save();
        }
    };

    return (
        <div className="animate-fade-in h-full p-2 pb-20">
            <header className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <h1 className="text-2xl font-bold">Breeding Reports</h1>
                {report && (
                    <button onClick={handleExportPdf} className="no-print flex items-center space-x-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg px-3 py-2 shadow-md transition-all active:scale-95 hover:shadow-lg self-start sm:self-center">
                        <PrintIcon className="w-5 h-5" />
                        <span>Export PDF</span>
                    </button>
                )}
            </header>
            
            <div className="no-print bg-white dark:bg-slate-800/50 p-4 rounded-lg mb-6 space-y-4">
                <h2 className="font-semibold text-lg">Select Date Range</h2>
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                        <label htmlFor="start-date" className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Start Date</label>
                        <input type="date" id="start-date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-gray-100 dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-md p-2"/>
                    </div>
                    <div className="flex-1">
                        <label htmlFor="end-date" className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">End Date</label>
                        <input type="date" id="end-date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-gray-100 dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-md p-2"/>
                    </div>
                </div>
                <button onClick={handleGenerateReport} disabled={isGenerating} className="w-full bg-gradient-to-br from-sky-500 to-blue-600 text-white font-semibold rounded-lg py-2 shadow-md transition-all active:scale-95 hover:shadow-lg disabled:opacity-50 disabled:cursor-wait">
                    {isGenerating ? 'Generating...' : 'Generate Report'}
                </button>
            </div>
            
            {report ? (
                <div id="report-content" className="bg-white dark:bg-slate-800 p-6 rounded-lg">
                    <h2 className="text-2xl font-bold mb-1 text-gray-900">Breeding Report</h2>
                    <p className="text-gray-500 mb-6">For the period: {report.startDate} to {report.endDate}</p>
                    
                    <section className="mb-6">
                        <h3 className="text-xl font-semibold mb-3 border-b border-gray-200 pb-2 text-gray-800">Breeding Outcomes</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-gray-800">
                            <StatDisplay label="Total Breedings" value={report.totalBreedings} large />
                            <StatDisplay label="Successful" value={report.successfulBreedings} />
                            <StatDisplay label="Unsuccessful" value={report.unsuccessfulBreedings} />
                            <StatDisplay label="Success Rate" value={report.successRate} />
                        </div>
                    </section>

                    <section className="mb-6">
                        <h3 className="text-xl font-semibold mb-3 border-b border-gray-200 pb-2 text-gray-800">Fry Survival</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-gray-800">
                            <StatDisplay label="Total Fry Counted" value={report.totalFryCount} />
                            <StatDisplay label="Fry Survived" value={report.survivedFry} />
                            <StatDisplay label="Survival Rate" value={report.survivalRate} />
                        </div>
                         <p className="text-xs text-gray-400 mt-2 text-center">Survival rate is based on fry from successful breedings where a 'Fry Count' was recorded.</p>
                    </section>

                     <section className="mb-6">
                        <h3 className="text-xl font-semibold mb-3 border-b border-gray-200 pb-2 text-gray-800">Timeline Averages</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-gray-800">
                            <StatDisplay label="Pairing to Eggs" value={report.avgTimeToLay} />
                            <StatDisplay label="Incubation Time" value={report.avgIncubationTime} />
                        </div>
                    </section>
                </div>
            ) : (
                <div className="text-center text-gray-500 dark:text-gray-400 py-10">
                    <p>Select a date range and click "Generate Report" to view analytics.</p>
                </div>
            )}
        </div>
    );
};

export default ReportsView;
