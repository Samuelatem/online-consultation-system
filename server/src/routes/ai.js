import express from 'express';

const router = express.Router();

// POST /api/ai/diagnose
// Body: { symptoms: string, duration?: string, severity?: 'mild'|'moderate'|'severe', testsText?: string }
router.post('/diagnose', async (req, res) => {
  try {
    const { symptoms = '', duration = '', severity = 'moderate', testsText = '' } = req.body || {};
    if (!symptoms || typeof symptoms !== 'string') {
      return res.status(400).json({ error: 'symptoms is required' });
    }

    const text = `${symptoms}\n${testsText}`.toLowerCase();

    // very simple rules engine baseline
    const suggestions = [];

    if (text.includes('fever') && text.includes('cough')) {
      suggestions.push({
        title: 'Possible Upper Respiratory Infection',
        rationale: 'Combination of fever and cough commonly indicates viral or bacterial respiratory infection.',
        nextSteps: [
          'Hydration and rest',
          'Consider antipyretics (if not contraindicated)',
          'If symptoms persist > 3 days or worsen, schedule in-person evaluation',
        ],
        urgency: 'low'
      });
    }

    if (text.includes('chest pain')) {
      suggestions.push({
        title: 'Chest Pain Evaluation Needed',
        rationale: 'Chest pain warrants risk stratification to exclude cardiac causes.',
        nextSteps: [
          'Assess characteristics (exertional, radiating, duration)',
          'If severe or associated with dyspnea/diaphoresis, advise urgent care/ER',
        ],
        urgency: 'high'
      });
    }

    if (text.includes('headache') && text.includes('blurred vision')) {
      suggestions.push({
        title: 'Neurologic Evaluation Consideration',
        rationale: 'Headache with visual changes could indicate migraine or other neurologic/ophthalmic issues.',
        nextSteps: [
          'Track triggers and response to analgesics',
          'If neurologic deficits occur, seek urgent evaluation',
        ],
        urgency: 'medium'
      });
    }

    if (testsText.toLowerCase().includes('crp') && /crp\s*[:=]\s*(\d+)/i.test(testsText)) {
      suggestions.push({
        title: 'Elevated Inflammatory Marker (CRP)',
        rationale: 'CRP noted in uploaded tests may point to inflammation or infection.',
        nextSteps: [
          'Correlate with symptoms and exam findings',
          'Consider follow-up labs or imaging as clinically indicated',
        ],
        urgency: 'medium'
      });
    }

    if (suggestions.length === 0) {
      suggestions.push({
        title: 'No Strong Signal Detected',
        rationale: 'Based on entered symptoms/tests, no specific pattern matched.',
        nextSteps: [
          'Monitor symptoms',
          'Consult with a clinician if symptoms persist, worsen, or new red flags appear',
        ],
        urgency: 'low'
      });
    }

    return res.json({
      input: { symptoms, duration, severity },
      suggestions,
      disclaimer: 'AI suggestions are not a diagnosis. Consult a licensed clinician for medical advice.'
    });
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

export default router;
