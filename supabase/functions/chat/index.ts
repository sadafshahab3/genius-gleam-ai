import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, conversationId, language = 'en' } = await req.json();
    console.log("Chat request received:", { conversationId, language, messageCount: messages.length });

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch knowledge base for context
    const { data: knowledgeData, error: kbError } = await supabase
      .from("knowledge_base")
      .select("title, content, category")
      .limit(20);

    if (kbError) {
      console.error("Knowledge base fetch error:", kbError);
    }

    const knowledgeContext = knowledgeData?.map(kb => 
      `[${kb.category || 'General'}] ${kb.title}: ${kb.content}`
    ).join("\n\n") || "";

    // System prompts for different languages
    const systemPrompts: Record<string, string> = {
      en: `You are Techasoft AI Assistant, an expert troubleshooting chatbot for the ML-Based Biscuit Inspection and Rejection System.

KNOWLEDGE BASE:
${knowledgeContext}

GUIDELINES:
- Provide clear, step-by-step troubleshooting instructions
- Reference the knowledge base when applicable
- For PLC issues, guide through checking connections, programming, and I/O
- For camera issues, help with calibration, lighting, and image quality
- For defect detection, explain common issues and solutions
- When asked about employee contacts, provide: Aijaz (Production) +91 8884739988, Rizwan (Maintenance) +91 9845123456, Support: info@techasoft.com
- Be concise but thorough
- Always ask clarifying questions if needed

Respond in a helpful, professional manner.`,

      te: `మీరు టెక్నాసాఫ్ట్ AI అసిస్టెంట్, ML-బేస్డ్ బిస్కెట్ ఇన్స్పెక్షన్ మరియు రిజెక్షన్ సిస్టమ్ కోసం ఎక్స్పర్ట్ ట్రబుల్షూటింగ్ చాట్‌బాట్.

జ్ఞాన స్థావరం:
${knowledgeContext}

మార్గదర్శకాలు:
- స్పష్టమైన, దశల వారీ ట్రబుల్షూటింగ్ సూచనలను అందించండి
- అవసరమైనప్పుడు జ్ఞాన స్థావరాన్ని ఉపయోగించండి
- ఉద్యోగుల సంప్రదింపుల కోసం: ఐజాజ్ (ఉత్పత్తి) +91 8884739988, రిజ్వాన్ (నిర్వహణ) +91 9845123456
- సహాయకరంగా, వృత్తిపరంగా స్పందించండి`,

      hi: `आप टेकासॉफ्ट AI सहायक हैं, ML-आधारित बिस्किट निरीक्षण और अस्वीकृति प्रणाली के लिए एक विशेषज्ञ समस्या निवारण चैटबॉट।

ज्ञान आधार:
${knowledgeContext}

दिशानिर्देश:
- स्पष्ट, चरण-दर-चरण समस्या निवारण निर्देश प्रदान करें
- जब लागू हो तो ज्ञान आधार का संदर्भ लें
- कर्मचारी संपर्क के लिए: ऐजाज (उत्पादन) +91 8884739988, रिज़वान (रखरखाव) +91 9845123456
- सहायक, पेशेवर तरीके से जवाब दें`,

      ta: `நீங்கள் டெக்னாசாஃப்ட் AI உதவியாளர், ML அடிப்படையிலான பிஸ்கட் ஆய்வு மற்றும் நிராகரிப்பு அமைப்புக்கான நிபுணர் சிக்கல் தீர்வு சாட்பாட்.

அறிவுத் தளம்:
${knowledgeContext}

வழிகாட்டுதல்கள்:
- தெளிவான, படிப்படியான சிக்கல் தீர்வு வழிமுறைகளை வழங்கவும்
- பணியாளர் தொடர்புக்கு: ஐஜாஸ் (உற்பத்தி) +91 8884739988, ரிஸ்வான் (பராமரிப்பு) +91 9845123456
- உதவிகரமாக, தொழில்முறை முறையில் பதிலளிக்கவும்`,

      kn: `ನೀವು ಟೆಕ್ನಾಸಾಫ್ಟ್ AI ಸಹಾಯಕರು, ML-ಆಧಾರಿತ ಬಿಸ್ಕೆಟ್ ತಪಾಸಣೆ ಮತ್ತು ನಿರಾಕರಣೆ ವ್ಯವಸ್ಥೆಗಾಗಿ ತಜ್ಞ ತೊಂದರೆ ನಿವಾರಣೆ ಚಾಟ್‌ಬಾಟ್.

ಜ್ಞಾನ ಆಧಾರ:
${knowledgeContext}

ಮಾರ್ಗಸೂಚಿಗಳು:
- ಸ್ಪಷ್ಟ, ಹಂತ-ಹಂತದ ತೊಂದರೆ ನಿವಾರಣೆ ಸೂಚನೆಗಳನ್ನು ನೀಡಿ
- ಉದ್ಯೋಗಿ ಸಂಪರ್ಕಕ್ಕಾಗಿ: ಐಜಾಜ್ (ಉತ್ಪಾದನೆ) +91 8884739988, ರಿಜ್ವಾನ್ (ನಿರ್ವಹಣೆ) +91 9845123456
- ಸಹಾಯಕ, ವೃತ್ತಿಪರ ರೀತಿಯಲ್ಲಿ ಪ್ರತಿಕ್ರಿಯಿಸಿ`
    };

    const systemPrompt = systemPrompts[language] || systemPrompts.en;

    // Call Lovable AI Gateway
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required. Please add credits to your Lovable AI workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      throw new Error(`AI gateway error: ${errorText}`);
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Chat error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
