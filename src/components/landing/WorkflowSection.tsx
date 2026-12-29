'use client';

import React, { useState } from 'react';
import { MOCK_WORKFLOW } from '@/data/mockData';
import { FileText, SearchCheck, Scale, PenTool, Activity, Clock, User, ChevronRight, Check } from 'lucide-react';

export const WorkflowSection: React.FC = () => {
  const [activeStep, setActiveStep] = useState(1);

  const getIcon = (iconName: string, isCurrent: boolean) => {
    const cls = `w-6 h-6 ${isCurrent ? 'text-slate-950 font-bold' : 'text-emerald-400'}`;
    switch (iconName) {
      case 'FileText': return <FileText className={cls} />;
      case 'SearchCheck': return <SearchCheck className={cls} />;
      case 'Scale': return <Scale className={cls} />;
      case 'PenTool': return <PenTool className={cls} />;
      default: return <Activity className={cls} />;
    }
  };

  const selectedWorkflow = MOCK_WORKFLOW.find(w => w.stepNumber === activeStep) || MOCK_WORKFLOW[0];

  return (
    <section id="alur" className="py-24 bg-slate-950/80 relative border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            <Activity className="w-3.5 h-3.5" />
            <span>Alur Standar Operasional TKKSD</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Tahapan Pelayanan Kerja Sama Daerah Kota Bontang
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Proses terstruktur 5 tahap sesuai petunjuk teknis Permendagri No. 22 Tahun 2020.
          </p>
        </div>

        {/* Step Selector Pipeline (Horizontal Scroll / Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 mb-10">
          {MOCK_WORKFLOW.map((step) => {
            const isActive = step.stepNumber === activeStep;
            return (
              <button
                key={step.stepNumber}
                onClick={() => setActiveStep(step.stepNumber)}
                className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between group ${
                  isActive
                    ? 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-400 text-slate-950 shadow-xl shadow-emerald-500/20 scale-[1.02]'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    isActive ? 'bg-slate-950 text-emerald-400' : 'bg-slate-800 text-slate-400'
                  }`}>
                    0{step.stepNumber}
                  </span>
                  <div className={`p-2 rounded-xl ${
                    isActive ? 'bg-slate-950/20' : 'bg-slate-950'
                  }`}>
                    {getIcon(step.icon, isActive)}
                  </div>
                </div>

                <div>
                  <p className={`text-xs font-bold line-clamp-1 ${isActive ? 'text-slate-950' : 'text-white'}`}>
                    {step.title}
                  </p>
                  <p className={`text-[11px] mt-1 flex items-center gap-1 ${isActive ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                    <Clock className="w-3 h-3" />
                    <span>{step.duration}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Step Detailed View Card */}
        <div className="glass-card rounded-2xl p-6 sm:p-8 border border-white/10 relative overflow-hidden">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left: Step Overview */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 font-bold text-xs rounded-full border border-emerald-500/30">
                  Tahap 0{selectedWorkflow.stepNumber} dari 05
                </span>
                <span className="text-xs text-slate-400 flex items-center gap-1 bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>{selectedWorkflow.duration}</span>
                </span>
              </div>

              <h3 className="text-2xl font-bold text-white tracking-tight">
                {selectedWorkflow.title}
              </h3>

              <div className="flex items-start gap-2 bg-slate-900/90 p-3 rounded-xl border border-slate-800 text-xs">
                <User className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 font-semibold">Pelaksana / Penanggung Jawab:</span>
                  <p className="text-slate-200 font-medium">{selectedWorkflow.actor}</p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed pt-2">
                {selectedWorkflow.description}
              </p>
            </div>

            {/* Right: Sub-tasks checklist */}
            <div className="lg:col-span-5 bg-slate-950 p-5 rounded-xl border border-white/5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>Rincian Kegiatan Tahap Ini</span>
              </h4>

              <div className="space-y-2.5">
                {selectedWorkflow.details.map((detail, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-2.5 bg-slate-900/70 rounded-lg border border-slate-800 text-xs">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-[11px] font-bold mt-0.5">
                      {idx + 1}
                    </div>
                    <span className="text-slate-200 leading-relaxed">{detail}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
