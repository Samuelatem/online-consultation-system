import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Activity, AlertCircle, AlertTriangle } from 'lucide-react';

const schema = z.object({
  symptoms: z.string().min(10, 'Please describe your symptoms (at least 10 characters)').max(2000),
  duration: z.string().optional(),
  severity: z.enum(['mild', 'moderate', 'severe']).default('moderate'),
  age: z.coerce.number().min(0).max(120).optional(),
  sex: z.enum(['male', 'female', 'other']).optional(),
  bodyLocation: z.string().optional(),
  associatedSymptoms: z.array(z.string()).optional()
});

const SymptomChecker = () => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [triage, setTriage] = useState(null);

  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      severity: 'moderate',
      sex: 'other',
      associatedSymptoms: []
    }
  });

  // Load last submission
  useEffect(() => {
    try {
      const saved = localStorage.getItem('symptomChecker:last');
      if (saved) {
        const parsed = JSON.parse(saved);
        reset({
          ...parsed,
        });
      }
    } catch {}
  }, [reset]);

  // Client-side triage heuristic
  const computeTriage = (values) => {
    const reasons = [];
    let level = 'low';

    const text = `${values.symptoms || ''}`.toLowerCase();
    const assoc = new Set(values.associatedSymptoms || []);
    const age = values.age ?? null;

    const has = (w) => text.includes(w);

    // Red flags
    if (
      (has('chest pain') && (has('shortness of breath') || assoc.has('shortness_of_breath'))) ||
      has('loss of consciousness') ||
      has('fainting') ||
      has('severe bleeding') ||
      has('uncontrolled bleeding') ||
      (has('severe headache') && (has('stiff neck') || assoc.has('neck_stiffness'))) ||
      has('slurred speech') ||
      has('facial droop') ||
      assoc.has('weakness')
    ) {
      level = 'high';
      reasons.push('Potential emergency red flags detected.');
    }

    // Moderate flags
    if (values.severity === 'severe') {
      if (level !== 'high') level = 'medium';
      reasons.push('Severe symptoms reported.');
    }
    if (assoc.has('fever') && values.duration && /\b(\d{2,}|7|week)\b/i.test(values.duration)) {
      if (level !== 'high') level = 'medium';
      reasons.push('Fever with prolonged duration.');
    }
    if (age !== null && (age < 2 || age > 70)) {
      if (level !== 'high') level = 'medium';
      reasons.push('Age group with increased risk.');
    }

    return { level, reasons };
  };

  const onSubmit = async (values) => {
    setLoading(true);
    setResult(null);
    try {
      // Save last submission
      localStorage.setItem('symptomChecker:last', JSON.stringify(values));

      // Compute triage locally
      const t = computeTriage(values);
      setTriage(t);

      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/ai/diagnose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setResult(data);
    } catch (e) {
      setResult({ error: e.message || String(e) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <Activity className="h-8 w-8 text-blue-600 mr-2" /> Symptom Checker
          </h1>
          <p className="text-gray-600 mt-2">Provide your symptoms and details. You will receive AI-assisted suggestions to discuss with your doctor.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow p-6">
            <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
              <div>
                <label className="block text-sm font-medium text-gray-700">Symptoms</label>
                <textarea
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={6}
                  placeholder="e.g., Fever for 3 days, dry cough, fatigue..."
                  {...register('symptoms')}
                />
                {errors.symptoms && (
                  <p className="text-sm text-red-600 mt-1">{errors.symptoms.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Age</label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g., 34"
                    {...register('age')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Sex</label>
                  <select
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    {...register('sex')}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Duration</label>
                  <input
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g., 3 days"
                    {...register('duration')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Severity</label>
                  <select
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    {...register('severity')}
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Body Location (optional)</label>
                <input
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="e.g., chest, lower abdomen, right knee"
                  {...register('bodyLocation')}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Associated Symptoms</label>
                <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                  {[
                    { key: 'fever', label: 'Fever' },
                    { key: 'chest_pain', label: 'Chest pain' },
                    { key: 'shortness_of_breath', label: 'Shortness of breath' },
                    { key: 'rash', label: 'Rash' },
                    { key: 'abdominal_pain', label: 'Abdominal pain' },
                    { key: 'headache', label: 'Headache' },
                    { key: 'neck_stiffness', label: 'Neck stiffness' },
                    { key: 'weakness', label: 'Weakness' },
                    { key: 'confusion', label: 'Confusion' },
                    { key: 'bleeding', label: 'Bleeding' },
                  ].map((opt) => (
                    <label key={opt.key} className="inline-flex items-center">
                      <input
                        type="checkbox"
                        value={opt.key}
                        className="mr-2"
                        {...register('associatedSymptoms')}
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>


              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Analyzing…' : 'Get Suggestions'}
              </button>
              <p className="text-xs text-gray-500 mt-2">Disclaimer: AI suggestions are not a diagnosis. Consult a clinician.</p>
            </form>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            {triage && (
              <div className={`mb-4 p-4 rounded-md border ${
                triage.level === 'high'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : triage.level === 'medium'
                  ? 'bg-yellow-50 border-yellow-200 text-yellow-800'
                  : 'bg-green-50 border-green-200 text-green-700'
              }`}>
                <div className="flex items-start">
                  <AlertTriangle className="h-5 w-5 mr-2 mt-0.5" />
                  <div>
                    <p className="font-semibold capitalize">Triage: {triage.level} urgency</p>
                    {triage.reasons && triage.reasons.length > 0 && (
                      <ul className="list-disc pl-5 text-sm mt-1">
                        {triage.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    )}
                    {triage.level === 'high' ? (
                      <p className="text-sm mt-2">If you are experiencing severe or worsening symptoms, seek urgent medical attention.</p>
                    ) : triage.level === 'medium' ? (
                      <p className="text-sm mt-2">We recommend booking a consultation soon to discuss these symptoms.</p>
                    ) : (
                      <p className="text-sm mt-2">Your symptoms appear non-urgent, but follow up with a clinician if they persist or worsen.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {!result && !triage && (
              <div className="text-gray-500 text-sm">Results will appear here.</div>
            )}
            {result?.error && (
              <div className="flex items-start bg-red-50 border border-red-200 text-red-700 p-3 rounded">
                <AlertCircle className="h-5 w-5 mr-2 mt-0.5" />
                <div>
                  <p className="font-medium">Error</p>
                  <p className="text-sm">{result.error}</p>
                </div>
              </div>
            )}
            {result?.suggestions && (
              <div className="space-y-4">
                {result.suggestions.map((s, idx) => (
                  <div key={idx} className="border border-gray-200 rounded-md p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900">{s.title}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${s.urgency === 'high' ? 'bg-red-100 text-red-700' : s.urgency === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{s.urgency}</span>
                    </div>
                    <p className="text-sm text-gray-700 mt-1">{s.rationale}</p>
                    {s.nextSteps && s.nextSteps.length > 0 && (
                      <ul className="list-disc pl-5 mt-2 text-sm text-gray-700">
                        {s.nextSteps.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                <div className="pt-2">
                  <Link to="/find-doctors" className="inline-flex items-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                    Book a consultation
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SymptomChecker;
