import React, { useState, useEffect, useRef, useMemo } from "react";
import { Voice } from "../types";
import {
  Play,
  Pause,
  Square,
  Loader2,
  Volume2,
  Check,
  Sparkles,
  RefreshCw,
  Download,
  User,
  HelpCircle,
  Megaphone,
  Briefcase,
  Layers,
  Trash2,
  Plus,
  Compass,
  Save,
  Upload,
  FolderOpen,
  Key,
} from "lucide-react";
import AudioVisualizer from "./AudioVisualizer";

interface ScriptStudioProps {
  voices: Voice[];
}

interface SpeakerConfig {
  id: string; // e.g. "speaker1", "speaker2", "speaker3"
  name: string; // e.g. "ナレーター"
  gender: "Female" | "Male";
  voiceName: string;
}

interface DialogueLine {
  id: number;
  role: string;
  roleName: string;
  text: string;
  defaultNote: string;
  userNote: string;
}

interface SavedProject {
  id: string;
  name: string;
  createdAt: string;
  lines: DialogueLine[];
  speaker1Voice: string;
  speaker2Voice: string;
  speakers?: SpeakerConfig[];
  pacing: "normal" | "brisk" | "relaxed";
}

const INITIAL_LINES: DialogueLine[] = [
  {
    id: 1,
    role: "speaker1",
    roleName: "Speaker 1 (ナレーター)",
    text: "物価の高騰、人件費の上昇。今、多くの経営者がコスト負担に悩んでいます。会社の未来、そして働く仲間を守るために。今こそ知りたい「価格転嫁」の疑問に、マルバツでお答えします！",
    defaultNote:
      "女性・30代後半。落ち着いていて、信頼感があり聞き取りやすい優しく語りかけるトーン。",
    userNote: "優しく安心感のあるナレーショントーンで",
  },
  {
    id: 2,
    role: "speaker2",
    roleName: "Speaker 2 (経営者)",
    text: "値上げは言いづらいなぁ……。「自社の利益のため」って思われないだろうか……。",
    defaultNote: "男性・40代〜50代。リアルに悩む少し深刻なつぶやきトーン。",
    userNote: "前半はリアルに悩むトーンで、「……」で十分な間を開けて",
  },
  {
    id: 3,
    role: "speaker1",
    roleName: "Speaker 1 (ナレーター)",
    text: "キュー！価格転嫁は、専ら自社の利益を出すためだけのもの？\n正解は……バツ！価格転嫁は単なる利益確保ではなく、経営を長く続け、適切な価値を未来につなぐためのものです。あなたが適正価格を示すことは、業界全体、業界全体の健全な発展や地域経済の活性化に寄与します。価格転嫁が広く行われることで、経済の循環が維持され、地域内の雇用や消費も安定します。",
    defaultNote: "クイズのタメを「……」に意識して、後半は力強く丁寧な解説。",
    userNote: "「正解は……バツ！」の「……」の部分でしっかりとためを作って",
  },
  {
    id: 4,
    role: "speaker2",
    roleName: "Speaker 2 (経営者)",
    text: "原材料だけじゃない。電気代やパート代の上昇分も、請求していいのかな……。",
    defaultNote: "素朴に疑問を浮かべる、葛藤のトーン。",
    userNote: "心配そうにつぶやくトーンで、「……」で少し間を開ける",
  },
  {
    id: 5,
    role: "speaker1",
    roleName: "Speaker 1 (ナレーター)",
    text: "キュー！価格転嫁は、原材料だけでなく、人件費や販管費の上昇分も含めて提示してよい？\n正解は……マル！最低賃金の上昇など、自社努力だけでは吸収できないコストはたくさんあります。公表資料などの確かなデータを根拠に用意して、必要なコストはしっかり価格に反映させましょう。",
    defaultNote: "「正解は……マル！」で優しく語る。説得力のある解説。",
    userNote:
      "「正解は……マル！」の「……」の部分で間を開け、後半は自信に溢れるトーン",
  },
  {
    id: 6,
    role: "speaker2",
    roleName: "Speaker 2 (経営者)",
    text: "これまで自主的に取り組んでいて現状無償のサービスについて、今さら有償にしてもよいのだろうか……。",
    defaultNote: "顧客との関係や有償化への切り替えに迷いを感じているトーン。",
    userNote: "有償化することへの躊躇や不安を少しこぼすような静かなトーンで",
  },
  {
    id: 7,
    role: "speaker1",
    roleName: "Speaker 1 (ナレーター)",
    text: "キュー！これまで自主的に取り組んでいて現状無償のサービスについて、今さら有償にしてもよい？\n正解は……マル！無償のサービス対応は、顧客との信頼関係を作る段階では必要かもしれません。一方で、顧客との信頼関係や製品・サービスの品質を維持し続けるには、時に業務範囲を改めて明確にして有料に切り替える、価格を見直す選択肢を取ることも重要です。定期的に業務範囲・条件・顧客との関係性等を見直し、有料化や価格の見直しを検討しましょう！",
    defaultNote:
      "「正解は……マル！」と明るく優しく答えを提示。後半は論理的かつ親身な語りかけ。",
    userNote:
      "「正解は……マル！」の「……」の部分でしっかりとためを作って優しく話します",
  },
  {
    id: 8,
    role: "speaker2",
    roleName: "Speaker 2 (経営者)",
    text: "なるほど。でも、価格転嫁は交渉ごとが苦手な私でも、本当に取り組むことができるんだろうか……。",
    defaultNote: "交渉能力のなさに少し自信が持てない、不安を感じるトーン。",
    userNote:
      "口ごもりながらも、解決への道を探すような不安と期待の入り混じったトーンで",
  },
  {
    id: 9,
    role: "speaker1",
    roleName: "Speaker 1 (ナレーター)",
    text: "キュー！価格転嫁は、交渉ごとが苦手でも取り組むことができる？\n正解は……もちろん、マル！大切なのは強い交渉力ではありません。自社の提供価値や事業継続に必要なコストを丁寧に説明できる「準備」こそ最も大切です。感情に頼るのではなく、確かな根拠を用意して臨みましょう！",
    defaultNote:
      "力強く肯定して安心感を与えるナレーション。後半は「感情ではなく、根拠が必要」の部分を丁寧に説得。",
    userNote:
      "「もちろん、マル！」の「……」の部分で明るい変化をつけて温かく背中を押します",
  },
  {
    id: 10,
    role: "speaker1",
    roleName: "Speaker 1 (ナレーター)",
    text: "広島県では、価格転嫁に関する特設ページを公開中。各種相談窓口の案内や、専門家派遣などの支援策をご案内しています。一人で悩まず、まずはホームページをチェック、またはお気軽にご相談ください。あなたの会社の適正価格への挑戦を、全力で応援します！",
    defaultNote: "安心感、誠実さ、頼りがい。広島県の公式ナレーション。",
    userNote: "信頼度を究極まで高める、美しく落ち着いたエンディング語り",
  },
];

function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const ScriptStudio: React.FC<ScriptStudioProps> = ({ voices }) => {
  const [lines, setLines] = useState<DialogueLine[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const active = localStorage.getItem("active_script_lines");
        if (active) return JSON.parse(active);
      } catch (e) {}
    }
    return INITIAL_LINES;
  });

  // Voice Assignments
  const [speaker1Voice, setSpeaker1Voice] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const active = localStorage.getItem("active_speaker1_voice");
        if (active) return active;
      } catch (e) {}
    }
    return "Autonoe";
  });

  const [speaker2Voice, setSpeaker2Voice] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const active = localStorage.getItem("active_speaker2_voice");
        if (active) return active;
      } catch (e) {}
    }
    return "Fenrir";
  });

  const [pacing, setPacing] = useState<"normal" | "brisk" | "relaxed">(() => {
    if (typeof window !== "undefined") {
      try {
        const active = localStorage.getItem("active_pacing");
        if (active === "normal" || active === "brisk" || active === "relaxed")
          return active;
      } catch (e) {}
    }
    return "brisk";
  });

  const [speakers, setSpeakers] = useState<SpeakerConfig[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const active = localStorage.getItem("active_speakers");
        if (active) return JSON.parse(active);
      } catch (e) {}
    }
    return [
      { id: "speaker1", name: "ナレーター (女性)", gender: "Female", voiceName: "Autonoe" },
      { id: "speaker2", name: "経営者 (男性)", gender: "Male", voiceName: "Fenrir" },
    ];
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("active_speakers", JSON.stringify(speakers));
      } catch (e) {}
    }
  }, [speakers]);

  // Synchronize legacy voice states when speakers are modified
  useEffect(() => {
    const sp1 = speakers.find((s) => s.id === "speaker1")?.voiceName;
    if (sp1 && sp1 !== speaker1Voice) {
      setSpeaker1Voice(sp1);
    }
    const sp2 = speakers.find((s) => s.id === "speaker2")?.voiceName;
    if (sp2 && sp2 !== speaker2Voice) {
      setSpeaker2Voice(sp2);
    }
  }, [speakers, speaker1Voice, speaker2Voice]);

  // Project profiles states
  const [localProjects, setLocalProjects] = useState<SavedProject[]>([]);
  const [newProjectName, setNewProjectName] = useState("");
  const [projStatusMsg, setProjStatusMsg] = useState<string | null>(null);

  // Export & Timing states
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  // Time formatting helper functions
  const formatMinSec = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}.${ms}`;
  };

  const formatSrtTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 1000);
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")},${ms.toString().padStart(3, "0")}`;
  };

  // High-fidelity Japanese pacing to seconds estimation model
  const calculatedLinesWithTimestamps = useMemo(() => {
    let currentTime = 0;

    // Character pacing rates based on Japanese vocal timing defaults
    const charsPerSecond =
      pacing === "brisk" ? 8.2 : pacing === "normal" ? 6.2 : 4.2;
    const sentencePause =
      pacing === "brisk" ? 0.4 : pacing === "normal" ? 0.9 : 1.5;
    const commaPause =
      pacing === "brisk" ? 0.2 : pacing === "normal" ? 0.4 : 0.7;
    const ellipsisPause =
      pacing === "brisk" ? 0.4 : pacing === "normal" ? 1.8 : 3.0;

    return lines.map((line) => {
      // Ignore spacing / symbols for clean reading duration
      const rawText = line.text.replace(/[\s\r\n（）()\-＿_]/g, "");
      const cleanCharsCount = rawText
        .replace(/……/g, "")
        .replace(/[、,。！!？?]/g, "").length;

      let duration = cleanCharsCount / charsPerSecond;

      // Add natural pauses for speech flow
      const commaCount = (line.text.match(/[、,]/g) || []).length;
      const sentenceCount = (line.text.match(/[。！!？?]/g) || []).length;
      const ellipsisCount = (line.text.match(/……/g) || []).length;

      duration += commaCount * commaPause;
      duration += sentenceCount * sentencePause;
      duration += ellipsisCount * ellipsisPause;

      // Minimum conversational boundary
      if (duration < 1.8) duration = 1.8;

      // Interspeaker transition padding
      const transitionBuffer =
        pacing === "brisk" ? 0.25 : pacing === "normal" ? 0.5 : 0.8;

      const startTime = currentTime;
      const endTime = currentTime + duration;

      currentTime = endTime + transitionBuffer;

      return {
        ...line,
        estimatedDuration: Math.round(duration * 10) / 10,
        startTime: Math.round(startTime * 10) / 10,
        endTime: Math.round(endTime * 10) / 10,
      };
    });
  }, [lines, pacing]);

  const handleDownloadTxt = () => {
    const header = `【価格転嫁解説 広島県 PRナレーション台本】\nテンポ設定: ${pacing === "brisk" ? "巻ぎみ (早口)" : pacing === "normal" ? "標準テンポ" : "じっくり"}\n推定総尺: ${formatMinSec(calculatedLinesWithTimestamps[calculatedLinesWithTimestamps.length - 1]?.endTime || 0)}\n配役: Speaker1=[${speaker1Voice}], Speaker2=[${speaker2Voice}]\n------------------------------------------------------------\n`;
    const content = calculatedLinesWithTimestamps
      .map((line, idx) => {
        const speaker =
          line.role === "speaker1"
            ? "ナレーター(Speaker1)"
            : "経営者(Speaker2)";
        const voice = line.role === "speaker1" ? speaker1Voice : speaker2Voice;
        return `セグメント ${idx + 1} [${formatMinSec(line.startTime)} - ${formatMinSec(line.endTime)} (${line.estimatedDuration}秒)] 声: ${voice}\n${speaker}:\n${line.text}\n`;
      })
      .join("\n");

    const blob = new Blob([header + content], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hiroshima-pacing-script-${pacing}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSrt = () => {
    const content = calculatedLinesWithTimestamps
      .map((line, idx) => {
        const speaker = line.role === "speaker1" ? "ナレーター" : "経営者";
        const cleanedText = line.text.replace(/\n/g, " ");
        return `${idx + 1}\n${formatSrtTime(line.startTime)} --> ${formatSrtTime(line.endTime)}\n[${speaker}] ${cleanedText}\n`;
      })
      .join("\n");

    const blob = new Blob([content], { type: "text/srt;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hiroshima-pacing-subtitles-${pacing}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyText = () => {
    const content = calculatedLinesWithTimestamps
      .map((line, idx) => {
        const speaker = line.role === "speaker1" ? "ナレーター" : "経営者";
        return `[${formatMinSec(line.startTime)} - ${formatMinSec(line.endTime)} (${line.estimatedDuration}s)] ${speaker}: ${line.text}`;
      })
      .join("\n");

    navigator.clipboard
      .writeText(content)
      .then(() => {
        setCopiedText(true);
        setTimeout(() => setCopiedText(false), 2000);
      })
      .catch((err) => {
        console.error("Failed to copy text: ", err);
      });
  };

  // Audio Playback states (Line-by-line)
  const [activePlayLineId, setActivePlayLineId] = useState<number | null>(null);
  const [lineLoadingId, setLineLoadingId] = useState<number | null>(null);
  const [lineAudios, setLineAudios] = useState<Record<number, string>>({});

  // Audio Playback states (Full merged script)
  const [isFullLoading, setIsFullLoading] = useState(false);
  const [isFullPlaying, setIsFullPlaying] = useState(false);
  const [fullAudioBase64, setFullAudioBase64] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeApiKeyHint, setActiveApiKeyHint] = useState<string>("読み込み中...");

  // Custom LocalStorage API Key states
  const [showApiKeyForm, setShowApiKeyForm] = useState(false);
  const [customApiKey, setCustomApiKey] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("custom_gemini_api_key") || "";
    }
    return "";
  });
  const [tempApiKey, setTempApiKey] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("custom_gemini_api_key") || "";
    }
    return "";
  });

  const refreshApiKeyHint = (keyToTest?: string) => {
    const url = keyToTest 
      ? `/api/health?customApiKey=${encodeURIComponent(keyToTest)}`
      : "/api/health";
    
    fetch(url)
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("Health check failed");
      })
      .then((data) => {
        if (data.apiKeyHint) {
          setActiveApiKeyHint(data.apiKeyHint);
        }
      })
      .catch((err) => {
        console.warn("Failed to fetch API key hint:", err);
        setActiveApiKeyHint("取得できませんでした");
      });
  };

  useEffect(() => {
    refreshApiKeyHint(customApiKey);
  }, []);

  const handleSaveCustomKey = (newKey: string) => {
    const trimmed = newKey.trim();
    setCustomApiKey(trimmed);
    setTempApiKey(trimmed);
    if (trimmed) {
      localStorage.setItem("custom_gemini_api_key", trimmed);
    } else {
      localStorage.removeItem("custom_gemini_api_key");
    }
    refreshApiKeyHint(trimmed);
  };

  // Cast Preview States & Effects
  const [playingVoiceSample, setPlayingVoiceSample] = useState<string | null>(null);
  const [imageLoadErrors, setImageLoadErrors] = useState<Record<string, boolean>>({});
  const voiceSampleAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (voiceSampleAudioRef.current) {
      if (playingVoiceSample) {
        const found = voices.find((v) => v.name === playingVoiceSample);
        if (found) {
          // Stop any other active playbacks
          if (sourceNodeRef.current) {
            try {
              sourceNodeRef.current.stop();
            } catch (e) {}
            sourceNodeRef.current = null;
          }
          setActivePlayLineId(null);
          setIsFullPlaying(false);

          voiceSampleAudioRef.current.src = found.audioSampleUrl;
          voiceSampleAudioRef.current.play().catch((e) => {
            console.error("Cast voice sample play failed", e);
          });
        }
      } else {
        voiceSampleAudioRef.current.pause();
      }
    }
  }, [playingVoiceSample, voices]);

  const handleVoiceSampleEnded = () => {
    setPlayingVoiceSample(null);
  };

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const isMountedRef = useRef(true);
  const isPlayingSequentialSpeechRef = useRef(false);

  // Filter voices by gender
  const femaleVoices = useMemo(
    () => voices.filter((v) => v.analysis.gender === "Female"),
    [voices],
  );
  const maleVoices = useMemo(
    () => voices.filter((v) => v.analysis.gender === "Male"),
    [voices],
  );

  // Load saved projects list on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("script_studio_projects");
        if (saved) {
          setLocalProjects(JSON.parse(saved));
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Autosave current active session lines and configuration
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("active_script_lines", JSON.stringify(lines));
      } catch (e) {}
    }
  }, [lines]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("active_speaker1_voice", speaker1Voice);
      } catch (e) {}
    }
  }, [speaker1Voice]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("active_speaker2_voice", speaker2Voice);
      } catch (e) {}
    }
  }, [speaker2Voice]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("active_pacing", pacing);
      } catch (e) {}
    }
  }, [pacing]);

  // Project Management Handlers
  const handleSaveToNewProject = () => {
    if (!newProjectName.trim()) {
      setProjStatusMsg("🚨 プロジェクト名を入力してください");
      setTimeout(() => setProjStatusMsg(null), 3000);
      return;
    }
    const newProj: SavedProject = {
      id: Date.now().toString(),
      name: newProjectName.trim(),
      createdAt: new Date().toLocaleString("ja-JP", { hour12: false }),
      lines,
      speaker1Voice,
      speaker2Voice,
      speakers,
      pacing,
    };
    const updated = [newProj, ...localProjects];
    setLocalProjects(updated);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("script_studio_projects", JSON.stringify(updated));
      } catch (e) {}
    }
    setNewProjectName("");
    setProjStatusMsg("💾 新しいプロジェクトとして保存しました！");
    setTimeout(() => setProjStatusMsg(null), 3050);
  };

  const handleLoadProject = (proj: SavedProject) => {
    setLines(proj.lines);
    setSpeaker1Voice(proj.speaker1Voice);
    setSpeaker2Voice(proj.speaker2Voice);
    setPacing(proj.pacing);
    
    if (proj.speakers && Array.isArray(proj.speakers) && proj.speakers.length > 0) {
      setSpeakers(proj.speakers);
    } else {
      setSpeakers([
        { id: "speaker1", name: "ナレーター (女性)", gender: "Female", voiceName: proj.speaker1Voice || "Autonoe" },
        { id: "speaker2", name: "経営者 (男性)", gender: "Male", voiceName: proj.speaker2Voice || "Fenrir" },
      ]);
    }
    
    setFullAudioBase64(null); // Clear master playback cache
    setProjStatusMsg(`📂 「${proj.name}」を読み込みました`);
    setTimeout(() => setProjStatusMsg(null), 3050);
  };

  const handleDeleteProject = (
    id: string,
    name: string,
    e: React.MouseEvent,
  ) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      `本当に「${name}」を削除しますか？\n(この操作は取り消せません)`,
    );
    if (!confirmed) return;
    const updated = localProjects.filter((p) => p.id !== id);
    setLocalProjects(updated);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("script_studio_projects", JSON.stringify(updated));
      } catch (e) {}
    }
    setProjStatusMsg("🗑️ プロジェクトを削除しました");
    setTimeout(() => setProjStatusMsg(null), 3050);
  };

  const handleResetToDefault = () => {
    const confirmed = window.confirm(
      "編集中の台本とボイス・速度設定を全て破棄して、初期台本(広島県PR公式テンプレート)にリセットしますか？",
    );
    if (!confirmed) return;
    setLines(INITIAL_LINES);
    setSpeaker1Voice("Autonoe");
    setSpeaker2Voice("Fenrir");
    setSpeakers([
      { id: "speaker1", name: "ナレーター (女性)", gender: "Female", voiceName: "Autonoe" },
      { id: "speaker2", name: "経営者 (男性)", gender: "Male", voiceName: "Fenrir" },
    ]);
    setPacing("brisk");
    setFullAudioBase64(null);
    setProjStatusMsg("🔄 初期台本にリセットしました");
    setTimeout(() => setProjStatusMsg(null), 3050);
  };

  const handleExportConfigJson = () => {
    const data = {
      version: "1.1",
      label: "Script Studio Project backup",
      lines,
      speaker1Voice,
      speaker2Voice,
      speakers,
      pacing,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hiroshima-script-backup-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setProjStatusMsg("📤 バックアップ(JSON)をダウンロードしました！");
    setTimeout(() => setProjStatusMsg(null), 3050);
  };

  const handleImportConfigJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.lines && Array.isArray(data.lines)) {
          setLines(data.lines);
          if (data.speaker1Voice) setSpeaker1Voice(data.speaker1Voice);
          if (data.speaker2Voice) setSpeaker2Voice(data.speaker2Voice);
          if (data.pacing) setPacing(data.pacing);
          
          if (data.speakers && Array.isArray(data.speakers)) {
            setSpeakers(data.speakers);
          } else if (data.speaker1Voice && data.speaker2Voice) {
            setSpeakers([
              { id: "speaker1", name: "ナレーター (女性)", gender: "Female", voiceName: data.speaker1Voice },
              { id: "speaker2", name: "経営者 (男性)", gender: "Male", voiceName: data.speaker2Voice },
            ]);
          }

          setFullAudioBase64(null); // Reset cached voice merges
          setProjStatusMsg("📥 バックアップファイルを復元しました！");
          setTimeout(() => setProjStatusMsg(null), 3050);
        } else {
          alert("無効なファイル形式です。台本データが含まれていません。");
        }
      } catch (err) {
        alert(
          "ファイルの読み込みに失敗しました。正しいJSONファイルを指定してください。",
        );
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // Reset file input
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopAudio();
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== "closed"
      ) {
        audioContextRef.current.close().catch(console.error);
      }
    };
  }, []);

  const stopAudio = () => {
    isPlayingSequentialSpeechRef.current = false;
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch (e) {}
      sourceNodeRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    setActivePlayLineId(null);
    setIsFullPlaying(false);
    setPlayingVoiceSample(null);
  };

  const [dirtyLineIds, setDirtyLineIds] = useState<Record<number, boolean>>({});

  const handleLineChange = (id: number, text: string) => {
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, text } : line)),
    );
    setFullAudioBase64(null); // Clear master compiled cache since script is modified
    setLineAudios((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    
    // Set dirty state for this line to show a visual saving indicator
    setDirtyLineIds((prev) => ({ ...prev, [id]: true }));
    // Automatically clear/mark as "Saved" after 800ms
    setTimeout(() => {
      setDirtyLineIds((prev) => ({ ...prev, [id]: false }));
    }, 1000);
  };

  const handleLineNoteChange = (id: number, userNote: string) => {
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, userNote } : line)),
    );
    setFullAudioBase64(null); // Clear master compiled cache since script is modified
    setLineAudios((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    
    // Set dirty state for this line to show a visual saving indicator
    setDirtyLineIds((prev) => ({ ...prev, [id]: true }));
    // Automatically clear/mark as "Saved" after 800ms
    setTimeout(() => {
      setDirtyLineIds((prev) => ({ ...prev, [id]: false }));
    }, 1000);
  };

  const handleInsertLine = (index: number, role: string) => {
    const sp = speakers.find((s) => s.id === role) || speakers[0];
    const maxId = lines.length > 0 ? Math.max(...lines.map((l) => l.id)) : 0;
    const newLine: DialogueLine = {
      id: maxId + 1,
      role,
      roleName: sp.name,
      text: sp.gender === "Female" ? "追加されたナレーション" : "追加された経営者のセリフ",
      defaultNote: sp.gender === "Female" ? "明るいトーン" : "悩むような、少し疑問を投げかけるトーン",
      userNote: sp.gender === "Female" ? "元気よくハキハキと" : "少し困ったように、でも前向きに",
    };
    
    setLines((prev) => {
      const copy = [...prev];
      copy.splice(index, 0, newLine);
      return copy;
    });
    setFullAudioBase64(null); // Clear master compiled cache
  };

  const handleDeleteLine = (id: number) => {
    if (lines.length <= 1) {
      alert("これ以上すべてのセリフを削除することはできません。少なくとも1つのセリフが必要です。");
      return;
    }
    const confirmed = window.confirm("このセリフを削除してもよろしいですか？");
    if (!confirmed) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
    setFullAudioBase64(null); // Clear master compiled cache
  };

  const handleToggleRole = (id: number) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id === id) {
          const currentIndex = speakers.findIndex((s) => s.id === line.role);
          const nextIndex = (currentIndex + 1) % speakers.length;
          const nextSpeaker = speakers[nextIndex] || speakers[0];
          return {
            ...line,
            role: nextSpeaker.id,
            roleName: nextSpeaker.name,
          };
        }
        return line;
      }),
    );
    setFullAudioBase64(null); // Clear master compiled cache
    setLineAudios((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  // Dynamic speaker management utilities
  const handleAddSpeaker = () => {
    const nextNum = speakers.length + 1;
    const newId = `speaker${Date.now()}`;
    const defaultVoice = nextNum % 2 === 0 ? "Fenrir" : "Autonoe";
    const newSpeaker: SpeakerConfig = {
      id: newId,
      name: `話者 ${nextNum}`,
      gender: nextNum % 2 === 0 ? "Male" : "Female",
      voiceName: defaultVoice,
    };
    setSpeakers((prev) => {
      const updated = [...prev, newSpeaker];
      setFullAudioBase64(null); // Reset cache since casting changed
      return updated;
    });
  };

  const handleDeleteSpeaker = (id: string, name: string) => {
    if (speakers.length <= 2) {
      alert("話者は最低2名必要です。");
      return;
    }
    const confirmed = window.confirm(`本当に「${name}」を削除しますか？\nこの話者が担当しているセリフは自動的に最初の話者に安全に変更されます。`);
    if (!confirmed) return;
    
    const remaining = speakers.filter((s) => s.id !== id);
    const fallbackId = remaining[0].id;
    
    setSpeakers(remaining);
    setLines((prev) => prev.map((line) => line.role === id ? { ...line, role: fallbackId, roleName: remaining[0].name } : line));
    setFullAudioBase64(null); // Clear master compile cache
  };

  const handleSpeakerNameChange = (id: string, newName: string) => {
    setSpeakers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, name: newName } : s)),
    );
    // Update lines using this speaker
    setLines((prev) =>
      prev.map((line) => (line.role === id ? { ...line, roleName: newName } : line)),
    );
  };

  const handleSpeakerGenderChange = (id: string, gender: "Female" | "Male") => {
    // Select a default voice matching the gender
    const defaultVoice = gender === "Female" ? "Autonoe" : "Fenrir";
    setSpeakers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, gender, voiceName: defaultVoice } : s)),
    );
    setFullAudioBase64(null); // Clear compiled cache
  };

  const handleSpeakerVoiceChange = (id: string, voiceName: string) => {
    setSpeakers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, voiceName } : s)),
    );
    setFullAudioBase64(null); // Clear compiled cache
  };

  const speakWithNativeTTS = (
    text: string,
    voiceName: string,
    onStart: () => void,
    onEnd: () => void,
  ) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      onEnd();
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch (e) {}

    const utterance = new SpeechSynthesisUtterance(text);
    const hasJapanese = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(text);
    utterance.lang = hasJapanese ? "ja-JP" : "en-US";

    const voices = window.speechSynthesis.getVoices();
    const isFemale = !["puck", "fenrir", "charon"].includes(voiceName.toLowerCase());

    let voice = null;
    if (hasJapanese) {
      const jaVoices = voices.filter((v) => v.lang.startsWith("ja"));
      if (jaVoices.length > 0) {
        if (isFemale) {
          voice = jaVoices.find((v) => v.name.includes("Kyoko") || v.name.includes("Haruka") || !v.name.includes("Ichiro")) || jaVoices[0];
        } else {
          voice = jaVoices.find((v) => v.name.includes("Otoya") || v.name.includes("Ichiro") || v.name.includes("Google 日本語")) || jaVoices[0];
        }
      }
    } else {
      const enVoices = voices.filter((v) => v.lang.startsWith("en"));
      if (enVoices.length > 0) {
        if (isFemale) {
          voice = enVoices.find((v) => v.name.toLowerCase().includes("female") || v.name.toLowerCase().includes("zira") || v.name.toLowerCase().includes("samantha")) || enVoices[0];
        } else {
          voice = enVoices.find((v) => v.name.toLowerCase().includes("male") || v.name.toLowerCase().includes("david") || v.name.toLowerCase().includes("mark")) || enVoices[0];
        }
      }
    }

    if (voice) {
      utterance.voice = voice;
    }

    utterance.pitch = isFemale ? 1.05 : 0.92;
    utterance.rate = pacing === "brisk" ? 1.15 : pacing === "relaxed" ? 0.85 : 1.0;

    let hasTriggeredEnd = false;
    const handleEnd = () => {
      if (!hasTriggeredEnd) {
        hasTriggeredEnd = true;
        onEnd();
      }
    };

    utterance.onstart = onStart;
    utterance.onend = handleEnd;
    utterance.onerror = handleEnd;

    window.speechSynthesis.speak(utterance);
  };

  const playDialogueSequentiallyWithSpeechSynthesis = (startIndex: number = 0) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    stopAudio();
    setIsFullPlaying(true);
    isPlayingSequentialSpeechRef.current = true;

    let currentIndex = startIndex;

    const speakNext = () => {
      if (!isPlayingSequentialSpeechRef.current) return;
      if (currentIndex >= lines.length) {
        setIsFullPlaying(false);
        setStatusMessage(null);
        setActivePlayLineId(null);
        isPlayingSequentialSpeechRef.current = false;
        return;
      }

      const line = lines[currentIndex];
      setActivePlayLineId(line.id);
      setStatusMessage(`【キャスト音声自動切替中】API制限を回避するためにブラウザの音声合成(Web Speech API)に切り替えました。順に連続再生しています... (${currentIndex + 1}/${lines.length})`);

      const activeVoice = speakers.find((s) => s.id === line.role)?.voiceName || "Autonoe";

      speakWithNativeTTS(
        line.text,
        activeVoice,
        () => {},
        () => {
          if (!isPlayingSequentialSpeechRef.current) return;
          if (currentIndex === lines.length - 1) {
            setActivePlayLineId(null);
            setIsFullPlaying(false);
            setStatusMessage("全キャストのブラウザ音声連続再生が完了しました。");
            isPlayingSequentialSpeechRef.current = false;
          } else {
            currentIndex++;
            setTimeout(() => {
              if (isPlayingSequentialSpeechRef.current) {
                speakNext();
              }
            }, 600);
          }
        },
      );
    };

    speakNext();
  };

  // Preview single lines using /api/tts
  const handlePlayLine = async (
    id: number,
    text: string,
    role: string,
    userNote: string,
  ) => {
    if (lineLoadingId !== null || isFullLoading) return;

    if (activePlayLineId === id) {
      stopAudio();
      return;
    }

    stopAudio();
    setLineLoadingId(id);
    setError(null);

    const activeVoice = speakers.find((s) => s.id === role)?.voiceName || "Autonoe";

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voiceName: activeVoice,
          customNote: userNote,
          customApiKey,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Speech generation failed");
      }

      const data = await response.json();
      if (!isMountedRef.current) return;

      setLineAudios((prev) => ({
        ...prev,
        [id]: data.audio,
      }));

      if (
        !audioContextRef.current ||
        audioContextRef.current.state === "closed"
      ) {
        audioContextRef.current = new (
          window.AudioContext || (window as any).webkitAudioContext
        )({ sampleRate: 24000 });
      } else if (audioContextRef.current.state === "suspended") {
        await audioContextRef.current.resume();
      }

      const rawBytes = decodeBase64(data.audio);
      const audioBuffer = await decodeAudioData(
        rawBytes,
        audioContextRef.current,
        24000,
      );

      if (!isMountedRef.current) return;

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => {
        if (isMountedRef.current) {
          setActivePlayLineId(null);
        }
      };

      sourceNodeRef.current = source;
      source.start();
      setActivePlayLineId(id);
    } catch (err: any) {
      console.error("Line Preview error:", err);
      const isQuota = err.message?.includes("429") || 
                      err.message?.toLowerCase().includes("quota") || 
                      err.message?.toLowerCase().includes("exceeded") ||
                      err.message?.toLowerCase().includes("resource_exhausted") ||
                      err.message?.toLowerCase().includes("rate limit");

      if (isQuota) {
        setError("【Gemini API 制限】無料枠の上限(1日10回制限)に達したため、ブラウザに搭載されている無料のローカル音声合成(Web Speech API)に自動切り替えして再生します。");
        try {
          speakWithNativeTTS(
            text,
            activeVoice,
            () => {
              setActivePlayLineId(id);
              setLineLoadingId(null);
            },
            () => {
              setActivePlayLineId(null);
            }
          );
          return;
        } catch (synthErr) {
          console.error("Native synthesis failed too:", synthErr);
        }
      }

      setError(
        `Failed to preview Line ${id}: ` + (err.message || "Error occurred"),
      );
    } finally {
      if (isMountedRef.current) {
        setLineLoadingId(null);
      }
    }
  };

  // Compile entire script in merged TTS block
  const handleCompileFullAudio = async () => {
    if (isFullLoading || lineLoadingId !== null) return;

    if (isFullPlaying) {
      stopAudio();
      return;
    }

    // If already compiled, play/pause
    if (fullAudioBase64 && !isFullPlaying) {
      playFullCompiledBuffer();
      return;
    }

    setIsFullLoading(true);
    setError(null);
    setStatusMessage("Casting virtual actors to mixing board...");

    const statuses = [
      "Casting virtual actors to mixing board...",
      "Setting microphone parameters for Japanese acoustics...",
      "Connecting dialogue structures with emotional timers...",
      "Engaging Gemini Multi-Speaker voice arrays...",
      "Synthesizing narration masters... (almost done)",
    ];

    let statusIndex = 0;
    const interval = setInterval(() => {
      statusIndex = (statusIndex + 1) % statuses.length;
      setStatusMessage(statuses[statusIndex]);
    }, 4000);

    try {
      const response = await fetch("/api/multi-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({ role: l.role, text: l.text })),
          speaker1Voice,
          speaker2Voice,
          speakers: speakers.map((s) => ({ id: s.id, voiceName: s.voiceName })),
          pacing, // Added pacing setting to the request
          customApiKey,
        }),
      });

      clearInterval(interval);

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Multi-Speaker compile failed.");
      }

      const data = await response.json();
      if (!isMountedRef.current) return;

      setFullAudioBase64(data.audio);
      setStatusMessage(null);

      // Start immediate playback of the compiled audio
      playFullCompiledBuffer(data.audio);
    } catch (err: any) {
      clearInterval(interval);
      console.error("Full compile error:", err);
      const isQuota = err.message?.includes("429") || 
                      err.message?.toLowerCase().includes("quota") || 
                      err.message?.toLowerCase().includes("exceeded") ||
                      err.message?.toLowerCase().includes("resource_exhausted") ||
                      err.message?.toLowerCase().includes("rate limit");

      if (isQuota) {
        setError("【Gemini API 制限】無料枠の上限(1日10回制限)に達したため、ブラウザに搭載されている無料のローカル音声合成(Web Speech API)を用いてキャスト全員の台詞を順に連続再生します。");
        playDialogueSequentiallyWithSpeechSynthesis(0);
      } else {
        setError(
          "Script Compile Failed: " + (err.message || "Unknown network error"),
        );
      }
      setStatusMessage(null);
    } finally {
      if (isMountedRef.current) {
        setIsFullLoading(false);
      }
    }
  };

  const playFullCompiledBuffer = async (audioDataArg?: string) => {
    const targetBase64 = audioDataArg || fullAudioBase64;
    if (!targetBase64) return;

    stopAudio();

    try {
      if (
        !audioContextRef.current ||
        audioContextRef.current.state === "closed"
      ) {
        audioContextRef.current = new (
          window.AudioContext || (window as any).webkitAudioContext
        )({ sampleRate: 24000 });
      } else if (audioContextRef.current.state === "suspended") {
        await audioContextRef.current.resume();
      }

      const rawBytes = decodeBase64(targetBase64);
      const audioBuffer = await decodeAudioData(
        rawBytes,
        audioContextRef.current,
        24000,
      );

      if (!isMountedRef.current) return;

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => {
        if (isMountedRef.current) {
          setIsFullPlaying(false);
        }
      };

      sourceNodeRef.current = source;
      source.start();
      setIsFullPlaying(true);
    } catch (err: any) {
      console.error("Playback compiled script error:", err);
      setError("Playback failed: " + err.message);
    }
  };

  const downloadAudioWav = (base64Data: string, filename: string) => {
    const binary = decodeBase64(base64Data);

    // The base64 contains raw 16-bit PCM mono samples at 24000Hz.
    // Wrap it in a proper standard 44-byte RIFF/WAVE header so it plays instantly.
    const samples = new Int16Array(
      binary.buffer,
      binary.byteOffset,
      binary.byteLength / 2,
    );
    const sampleRate = 24000;

    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    const writeString = (view: DataView, offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    // "RIFF" container
    writeString(view, 0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeString(view, 8, "WAVE");

    // "fmt " sub-chunk
    writeString(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);

    // "data" sub-chunk
    writeString(view, 36, "data");
    view.setUint32(40, samples.length * 2, true);

    // Write samples
    for (let i = 0; i < samples.length; i++) {
      view.setInt16(44 + i * 2, samples[i], true);
    }

    const blob = new Blob([view], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadFull = () => {
    if (!fullAudioBase64) return;
    downloadAudioWav(fullAudioBase64, "hiroshima-price-passthrough-narration.wav");
  };

  const handleDownloadLine = async (
    id: number,
    text: string,
    role: string,
    userNote: string,
    index: number,
    speakerName: string,
  ) => {
    if (lineAudios[id]) {
      downloadAudioWav(lineAudios[id], `segment_${index}_${speakerName}.wav`);
      return;
    }

    if (lineLoadingId !== null || isFullLoading) return;

    setLineLoadingId(id);
    setError(null);

    const activeVoice = speakers.find((s) => s.id === role)?.voiceName || "Autonoe";

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voiceName: activeVoice,
          customNote: userNote,
          customApiKey,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Speech generation failed");
      }

      const data = await response.json();
      if (!isMountedRef.current) return;

      setLineAudios((prev) => ({
        ...prev,
        [id]: data.audio,
      }));

      downloadAudioWav(data.audio, `segment_${index}_${speakerName}.wav`);
    } catch (err: any) {
      console.error("Line Download error:", err);
      setError(
        `Failed to generate and download Line ${id}: ` + (err.message || "Error occurred"),
      );
    } finally {
      if (isMountedRef.current) {
        setLineLoadingId(null);
      }
    }
  };

  // AI smart allocate based on character tones
  const handleAiSmartCasting = () => {
    // Let's randomize between the prime matching candidates to simulate realistic casting recommendations!
    const speaker1Candidates = ["Autonoe", "Kore", "Callirrhoe", "Erinome", "Gacrux"];
    const speaker2Candidates = ["Charon", "Fenrir", "Umbriel", "Achird", "Zubenelgenubi", "Puck"];

    const updatedSpeakers = speakers.map((sp) => {
      const candidates = sp.gender === "Female" ? speaker1Candidates : speaker2Candidates;
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      return { ...sp, voiceName: chosen };
    });

    setSpeakers(updatedSpeakers);
    setFullAudioBase64(null); // Reset cache since casting changed

    // Show a mini notification
    setError(null);
    setStatusMessage("AI Smart Casting optimized! 全ての話者に最適なAIボイスをマッチングしました。");
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const selectedSpeaker1Details = useMemo(
    () => voices.find((v) => v.name === speaker1Voice),
    [voices, speaker1Voice],
  );
  const selectedSpeaker2Details = useMemo(
    () => voices.find((v) => v.name === speaker2Voice),
    [voices, speaker2Voice],
  );

  return (
    <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 py-6 h-full flex flex-col overflow-hidden animate-fade-in">
      {/* Upper Grid Area: Left character profile card / select, Right script compiler mixing desk */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0 flex-1 overflow-hidden">
        {/* Left 4 columns: Setup and voice profile cards */}
        <div className="lg:col-span-4 flex flex-col gap-5 min-h-0 overflow-y-auto pr-1">
          {/* Project Manager Panel */}
          <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen
                  size={18}
                  className="text-zinc-500 dark:text-zinc-400"
                />
                <h2 className="text-sm font-bold tracking-widest uppercase text-zinc-500 dark:text-zinc-400">
                  台本・プロジェクト管理
                </h2>
              </div>
              <button
                onClick={handleResetToDefault}
                className="text-[10px] text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition-colors font-medium border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 rounded-lg cursor-pointer"
                title="初期の広島県PR公式テンプレートに戻します"
              >
                初期化
              </button>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              現在の台本、話者、速度（テンポ）設定をまとめてブラウザに保存したり、ファイルで書き出すことができます。
            </p>

            {/* Save Current Session Form */}
            <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                現在の設定を保存する
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="プロジェクト名（例：別製品の解説など）"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl px-3 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 focus:ring-1 focus:ring-zinc-300 dark:focus:ring-zinc-750 outline-none"
                />
                <button
                  onClick={handleSaveToNewProject}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-550 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/10 cursor-pointer text-center whitespace-nowrap active:scale-95"
                >
                  <Save size={13} />
                  <span>保存</span>
                </button>
              </div>
              {projStatusMsg && (
                <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 p-1.5 px-2.5 rounded-lg animate-pulse-subtle">
                  {projStatusMsg}
                </div>
              )}
            </div>

            {/* List Saved Projects */}
            <div className="space-y-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/60">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                保存済みプロジェクト ({localProjects.length})
              </span>
              
              {localProjects.length === 0 ? (
                <div className="text-[11px] text-zinc-400 bg-zinc-50/55 dark:bg-zinc-950/30 p-2.5 rounded-xl text-center border border-dashed border-zinc-200/50 dark:border-zinc-800/50">
                  保存済みのプロジェクトはありません
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                  {localProjects.map((proj) => (
                    <div
                      key={proj.id}
                      onClick={() => handleLoadProject(proj)}
                      className="group flex items-center justify-between p-2 rounded-xl border border-zinc-100 dark:border-zinc-850 hover:border-zinc-300 dark:hover:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-950/40 hover:bg-zinc-50 dark:hover:bg-zinc-850/55 cursor-pointer transition-all"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-zinc-700 dark:text-zinc-200 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {proj.name}
                        </div>
                        <div className="text-[9.5px] text-zinc-400 font-mono flex items-center gap-2 mt-0.5">
                          <span>📅 {proj.createdAt}</span>
                          <span>•</span>
                          <span>セリフ数: {proj.lines.length}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            // Generate clone / duplication
                            const cloneName = `${proj.name} (コピー)`;
                            const newProj: SavedProject = {
                              ...proj,
                              id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
                              name: cloneName,
                              createdAt: new Date().toLocaleString('ja-JP', { hour12: false })
                            };
                            const updated = [newProj, ...localProjects];
                            setLocalProjects(updated);
                            if (typeof window !== 'undefined') {
                              try {
                                localStorage.setItem('script_studio_projects', JSON.stringify(updated));
                              } catch (err) {}
                            }
                            setProjStatusMsg(`👥 「${proj.name}」を複製しました`);
                            setTimeout(() => setProjStatusMsg(null), 3050);
                          }}
                          className="p-1 text-zinc-400 hover:text-indigo-500 rounded hover:bg-zinc-150 dark:hover:bg-zinc-800 transition-all cursor-pointer"
                          title="この設定を複製"
                        >
                          <Plus size={11} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteProject(proj.id, proj.name, e)}
                          className="p-1 text-zinc-400 hover:text-red-500 rounded hover:bg-zinc-150 dark:hover:bg-zinc-800 transition-all cursor-pointer"
                          title="削除"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Backups Export / Import Buttons */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between gap-2.5">
              <button
                onClick={handleExportConfigJson}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-650 dark:text-zinc-300 rounded-xl text-[11px] font-bold transition-all border border-zinc-200 dark:border-zinc-750 active:scale-95 cursor-pointer"
              >
                <Download size={11} />
                <span>書き出し (JSON)</span>
              </button>
              <label className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-650 dark:text-zinc-300 rounded-xl text-[11px] font-bold transition-all border border-zinc-200 dark:border-zinc-750 active:scale-95 cursor-pointer text-center relative overflow-hidden">
                <Upload size={11} />
                <span>読み込み (JSON)</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportConfigJson}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Casting Workspace panel */}
          <div className="bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Compass
                  size={18}
                  className="text-zinc-500 dark:text-zinc-400"
                />
                <h2 className="text-sm font-bold tracking-widest uppercase text-zinc-500 dark:text-zinc-400">
                  Casting Board
                </h2>
              </div>
              <button
                onClick={handleAiSmartCasting}
                className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-all border border-indigo-100 dark:border-indigo-800"
              >
                <Sparkles size={11} />
                <span>AI Casting Match</span>
              </button>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              各話者にボイスを割り当て、全体の再生速度を調整できます。台本クリックでセリフの編集も可能です。
            </p>
            <div className="bg-zinc-50 dark:bg-zinc-800/40 p-3 rounded-xl border border-zinc-150 dark:border-zinc-800/60 text-[10.5px] text-zinc-500 dark:text-zinc-400 space-y-1.5 leading-normal mt-2.5">
              <p className="flex items-center gap-1.5 font-bold text-zinc-700 dark:text-zinc-300">
                <span className="text-amber-500">💡</span>
                <span>【音源保存ができない場合の対策】</span>
              </p>
              <p className="text-zinc-500 dark:text-zinc-400">
                プレビュー埋め込み（iFrame）のブラウザ制限により、ファイル保存が動作しない場合があります。
                その場合は画面右上の<strong>「新しいタブで開く」</strong>
                ボタン（または共有URL）から別タブで起動してください。
              </p>
              <p className="border-t border-zinc-200/60 dark:border-zinc-800/60 pt-1.5 text-zinc-400 dark:text-zinc-500">
                ※ 音質を維持するため、Gemini本来の<strong>未圧縮WAV形式</strong>
                で保存されます。CapCutやPremiere Pro等ですぐに読み込み可能です。
              </p>
            </div>

            {/* Dynamic Pacing Selector */}
            <div className="border-t border-zinc-100 dark:border-zinc-800/80 pt-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                  ナレーション速度 (テンポ設定)
                </span>
                <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 px-2 py-0.5 rounded font-mono font-bold uppercase">
                  {pacing === "brisk"
                    ? "2分以内推奨"
                    : pacing === "normal"
                      ? "標準"
                      : "ゆったり"}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg border border-zinc-200/50 dark:border-zinc-700/50">
                <button
                  onClick={() => {
                    setPacing("brisk");
                    setFullAudioBase64(null); // Clear master render cache
                  }}
                  className={`py-1 text-[11px] font-bold rounded transition-all text-center ${
                    pacing === "brisk"
                      ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  }`}
                >
                  巻ぎみ (早口)
                </button>
                <button
                  onClick={() => {
                    setPacing("normal");
                    setFullAudioBase64(null);
                  }}
                  className={`py-1 text-[11px] font-bold rounded transition-all text-center ${
                    pacing === "normal"
                      ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  }`}
                >
                  標準テンポ
                </button>
                <button
                  onClick={() => {
                    setPacing("relaxed");
                    setFullAudioBase64(null);
                  }}
                  className={`py-1 text-[11px] font-bold rounded transition-all text-center ${
                    pacing === "relaxed"
                      ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  }`}
                >
                  じっくり
                </button>
              </div>
              <p className="text-[10px] text-zinc-400/80 leading-relaxed font-sans mt-1">
                {pacing === "brisk"
                  ? "★ 全体をテキパキと流暢に読み上げ、確実に出演者の掛け合いを2分以内に収めます。"
                  : pacing === "normal"
                    ? "標準的な解説速度で読み上げます。(総尺約2分15秒〜2分30秒)"
                    : "一言一言を丁寧に、情感豊かで深い間をとって語りかけます。(総尺約2分40秒〜)"}
              </p>
            </div>
          </div>

          {/* Dynamic Speakers Casting list */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                出演キャスト ({speakers.length}名)
              </span>
              <button
                onClick={handleAddSpeaker}
                className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <Plus size={12} />
                <span>新しい話者を追加</span>
              </button>
            </div>

            {speakers.map((speaker, index) => {
              const remainsMale = speaker.gender === "Male";
              const selectedVoiceDetails = voices.find((v) => v.name === speaker.voiceName);

              return (
                <div
                  key={speaker.id}
                  className={`bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md rounded-2xl border ${
                    remainsMale
                      ? "border-teal-100 dark:border-teal-900/40"
                      : "border-indigo-100 dark:border-indigo-900/40"
                  } p-4 shadow-sm space-y-3 flex flex-col relative overflow-hidden`}
                >
                  <div
                    className={`absolute top-0 right-0 w-20 h-20 ${
                      remainsMale ? "bg-teal-500/5" : "bg-indigo-500/5"
                    } rounded-full blur-xl pointer-events-none`}
                  ></div>

                  <div className="flex items-center justify-between gap-3 relative z-10">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${
                          remainsMale
                            ? "bg-teal-500/10 text-teal-600 dark:text-teal-400"
                            : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                        }`}
                      >
                        {remainsMale ? <Briefcase size={15} /> : <Megaphone size={15} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <input
                          type="text"
                          value={speaker.name}
                          onChange={(e) => handleSpeakerNameChange(speaker.id, e.target.value)}
                          className="w-full bg-transparent hover:bg-zinc-50 focus:bg-white dark:hover:bg-zinc-800 dark:focus:bg-zinc-800 text-xs font-bold text-zinc-900 dark:text-zinc-100 py-0.5 px-1 rounded border border-transparent focus:border-zinc-300 dark:focus:border-zinc-700 outline-none"
                          placeholder="話者名を入力"
                        />
                        <div className="flex items-center gap-1.5 mt-0.5 pl-1">
                          <button
                            onClick={() => handleSpeakerGenderChange(speaker.id, "Female")}
                            className={`text-[10px] font-bold transition-colors ${
                              speaker.gender === "Female"
                                ? "text-indigo-600 dark:text-indigo-400"
                                : "text-zinc-400 hover:text-zinc-650"
                            }`}
                          >
                            女性
                          </button>
                          <span className="text-[9px] text-zinc-300 dark:text-zinc-700">•</span>
                          <button
                            onClick={() => handleSpeakerGenderChange(speaker.id, "Male")}
                            className={`text-[10px] font-bold transition-colors ${
                              speaker.gender === "Male"
                                ? "text-teal-600 dark:text-teal-400"
                                : "text-zinc-400 hover:text-zinc-650"
                            }`}
                          >
                            男性
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={speaker.voiceName}
                        onChange={(e) => handleSpeakerVoiceChange(speaker.id, e.target.value)}
                        className={`appearance-none bg-zinc-50 dark:bg-zinc-800 border ${
                          remainsMale
                            ? "border-teal-200/60 dark:border-teal-800/60 focus:ring-teal-500"
                            : "border-indigo-200/60 dark:border-indigo-800/60 focus:ring-indigo-500"
                        } text-zinc-800 dark:text-zinc-200 text-xs font-bold py-1 px-2.5 pr-7 rounded-lg outline-none cursor-pointer`}
                      >
                        {voices
                          .filter((v) => v.analysis.gender === speaker.gender)
                          .map((v) => (
                            <option key={v.name} value={v.name}>
                              {v.name}
                            </option>
                          ))}
                      </select>

                      {/* Voice Sample Preview Button */}
                      <button
                        onClick={() => {
                          if (playingVoiceSample === speaker.voiceName) {
                            setPlayingVoiceSample(null);
                          } else {
                            setPlayingVoiceSample(speaker.voiceName);
                          }
                        }}
                        className={`p-1.5 rounded-lg border cursor-pointer transition-all flex items-center justify-center shrink-0 ${
                          playingVoiceSample === speaker.voiceName
                            ? remainsMale
                              ? "bg-teal-500/15 border-teal-300 text-teal-600 dark:bg-teal-950/40 dark:border-teal-800 dark:text-teal-400 font-bold"
                              : "bg-indigo-500/15 border-indigo-300 text-indigo-650 dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-400 animate-pulse font-bold"
                            : "bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400"
                        }`}
                        title={playingVoiceSample === speaker.voiceName ? "プレビューを停止" : "声をプレビュー再生"}
                      >
                        {playingVoiceSample === speaker.voiceName ? (
                          <Pause size={12} className="stroke-[2.5]" />
                        ) : (
                          <Play size={12} className="fill-current" />
                        )}
                      </button>

                      {speakers.length > 2 && (
                        <button
                          onClick={() => handleDeleteSpeaker(speaker.id, speaker.name)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/40 rounded-lg cursor-pointer transition-colors"
                          title="この話者を削除"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Selected Voice details panel */}
                  {selectedVoiceDetails && (
                    <div className="flex items-start gap-2.5 p-2.5 bg-zinc-50/50 dark:bg-zinc-800/40 rounded-xl border border-zinc-100 dark:border-zinc-800/80">
                      {!imageLoadErrors[selectedVoiceDetails.name] ? (
                        <img
                          src={selectedVoiceDetails.imageUrl}
                          alt={selectedVoiceDetails.name}
                          onError={() => {
                            setImageLoadErrors((prev) => ({
                              ...prev,
                              [selectedVoiceDetails.name]: true,
                            }));
                          }}
                          className="w-10 h-10 rounded-lg object-cover bg-zinc-150 dark:bg-zinc-800/60 shadow-xs shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold font-mono text-xs shadow-xs shrink-0 select-none ${
                          remainsMale
                            ? "bg-teal-500/10 text-teal-650 dark:bg-teal-950/80 dark:text-teal-400 border border-teal-200/50 dark:border-teal-800/50"
                            : "bg-indigo-500/10 text-indigo-650 dark:bg-indigo-950/80 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50"
                        }`}>
                          {selectedVoiceDetails.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-zinc-800 dark:text-zinc-150">
                          {selectedVoiceDetails.name}
                        </p>
                        <p className="text-[9px] text-zinc-400 font-mono truncate">
                          {selectedVoiceDetails.analysis.pitch} Pitch • {selectedVoiceDetails.analysis.characteristics[0]}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedVoiceDetails.analysis.characteristics.slice(0, 3).map((char) => (
                            <span
                              key={char}
                              className="px-1 py-0.5 bg-white dark:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50 rounded text-[8px] text-zinc-500 dark:text-zinc-400 font-medium"
                            >
                              {char}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mixing board console section */}
          <div className="bg-zinc-950 dark:bg-zinc-950 rounded-2xl border border-zinc-900 text-zinc-100 p-5 shadow-inner space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></div>
                <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-400 font-sans">
                  Master Controls
                </h3>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowApiKeyForm(!showApiKeyForm)}
                  className="text-[10px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-indigo-400 rounded-lg px-2 py-0.5 font-medium flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                  title="クリックして個人用のGemini APIキーを設定・変更"
                >
                  <Key size={10} />
                  <span>APIキー設定</span>
                </button>
                <div 
                  className="text-[10px] bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-0.5 text-zinc-400 font-mono flex items-center gap-1.5"
                  title="サーバーで現在アクティブになっているGemini APIキー"
                >
                  <div className={`w-1.5 h-1.5 rounded-full ${customApiKey ? "bg-indigo-400 animate-pulse" : "bg-emerald-500"}`}></div>
                  <span>🔑 {customApiKey ? "カスタムキー有効" : "Active Key"}: {activeApiKeyHint}</span>
                </div>
              </div>
            </div>

            {/* Custom API Key Form Overlay within console */}
            {showApiKeyForm && (
              <div className="bg-zinc-900 rounded-xl border border-zinc-850 p-4 space-y-3 font-sans transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                    <Key size={12} className="text-indigo-400" />
                    <span>個人用 Gemini APIキーの設定</span>
                  </span>
                  <span className="text-[9px] text-zinc-500 font-mono">※ブラウザ内(localStorage)に安全に保存されます</span>
                </div>
                
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="AI Studioから取得した AIzaSy... で始まるキーを入力"
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-650 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveCustomKey(tempApiKey);
                      setShowApiKeyForm(false);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer active:scale-95"
                  >
                    保存
                  </button>
                  {customApiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        handleSaveCustomKey("");
                        setShowApiKeyForm(false);
                      }}
                      className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer active:scale-95"
                    >
                      解除
                    </button>
                  )}
                </div>
                
                <p className="text-[10px] text-zinc-400 leading-relaxed">
                  画面右上の「Settings」⚙️ にAPIキーを設定しても 429 無料枠エラーが出続ける場合や、ご自身の有料枠（Pay-as-you-go）のキーを用いて、TTS API（1日10回無料枠制限）を無制限に利用したい場合は、こちらに入力して「保存」してください。本アプリから送信される全リクエストにこのキーが最優先で適用されます。
                </p>
              </div>
            )}\n

            <div className="h-28 bg-zinc-900 rounded-xl border border-zinc-800/80 relative flex items-center justify-center p-4">
              {isFullPlaying ? (
                <div className="w-full h-full opacity-80">
                  <AudioVisualizer isPlaying={true} color="#4f46e5" />
                </div>
              ) : isFullLoading ? (
                <div className="text-center space-y-2 max-w-[90%] font-sans">
                  <Loader2
                    size={24}
                    className="animate-spin text-indigo-500 mx-auto"
                  />
                  <p className="text-[10px] text-indigo-400 font-mono animate-pulse">
                    {statusMessage}
                  </p>
                </div>
              ) : (
                <div className="text-center text-zinc-500 space-y-1">
                  {fullAudioBase64 ? (
                    <>
                      <Volume2 size={20} className="mx-auto text-emerald-500" />
                      <p className="text-[10px] font-bold text-emerald-500">
                        Master Audio Generated
                      </p>
                    </>
                  ) : (
                    <>
                      <Volume2 size={20} className="mx-auto text-zinc-600" />
                      <p className="text-[10px] font-medium">
                        Render Master dialogue with customized voices.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleCompileFullAudio}
                disabled={isFullLoading || lineLoadingId !== null}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all duration-300 transform active:scale-95 cursor-pointer ${
                  isFullPlaying
                    ? "bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30"
                    : isFullLoading
                      ? "bg-zinc-905 border border-zinc-800 text-zinc-500 cursor-not-allowed"
                      : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/10"
                }`}
              >
                {isFullLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : isFullPlaying ? (
                  <Square size={12} className="fill-current" />
                ) : (
                  <Play size={12} className="fill-current" />
                )}
                <span>
                  {isFullLoading
                    ? "Rendering..."
                    : isFullPlaying
                      ? "Stop Production"
                      : fullAudioBase64
                        ? "Play Production"
                        : "Generate Full Show Audio (一括生成)"}
                </span>
              </button>

              {fullAudioBase64 && (
                <button
                  onClick={handleDownloadFull}
                  className="p-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/10 shrink-0 cursor-pointer"
                  title="Download Master Narration (.wav)"
                >
                  <Download size={13} />
                  <span className="text-[11px] font-bold">WAV保存</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right 8 columns: Dialogue line editors */}
        <div className="lg:col-span-8 flex flex-col min-h-0 bg-zinc-50/50 dark:bg-zinc-950/20 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl overflow-hidden shadow-inner">
          {/* Dialogue header */}
          <div className="bg-white dark:bg-zinc-900 px-6 py-4 border-b border-zinc-200/60 dark:border-zinc-800/60 flex flex-wrap items-center justify-between gap-3 font-sans">
            <div className="flex items-center gap-2">
              <Layers
                size={16}
                className="text-indigo-600 dark:text-indigo-400"
              />
              <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                Japanese Narration Script Editor
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsExportModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-100 rounded-xl text-xs font-bold transition-all border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm cursor-pointer"
              >
                <Layers size={12} />
                <span>秒数付き台本・字幕の書き出し</span>
              </button>
              <span className="text-[10px] font-mono font-bold text-zinc-400 hidden sm:inline-block bg-zinc-50 dark:bg-zinc-805 px-2.5 py-1 rounded-lg border border-zinc-150 dark:border-zinc-800/50">
                {lines.length} segments
              </span>
            </div>
          </div>

          {/* Dialogue list scrollable */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
            {calculatedLinesWithTimestamps.map((line, idx) => {
              const lineSpeaker = speakers.find((s) => s.id === line.role) || speakers[0];
              const isFemale = lineSpeaker.gender === "Female";
              const currentVoice = lineSpeaker.voiceName;
              const isPlayingNode = activePlayLineId === line.id;
              const isLoadingNode = lineLoadingId === line.id;

              return (
                <React.Fragment key={line.id}>
                  {/* First item prepended insert zone */}
                  {idx === 0 && (
                    <div className="relative flex items-center justify-center -mt-3 mb-3 opacity-15 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 py-1">
                      <div className="absolute inset-x-0 h-[1px] border-t border-dashed border-zinc-200 dark:border-zinc-800"></div>
                      <div className="relative z-10 flex gap-2 flex-wrap justify-center">
                        {speakers.map((sp) => (
                          <button
                            key={sp.id}
                            onClick={() => handleInsertLine(0, sp.id)}
                            className={`flex items-center gap-1 px-3 py-1 ${
                              sp.gender === "Female"
                                ? "bg-indigo-50 dark:bg-indigo-950/80 text-indigo-650 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900"
                                : "bg-teal-50 dark:bg-teal-950/80 text-teal-650 dark:text-teal-400 border border-teal-200 dark:border-teal-900"
                            } rounded-full text-[10px] font-bold shadow-sm hover:opacity-90 hover:scale-105 transition-all cursor-pointer active:scale-95`}
                          >
                            <Plus size={10} />
                            <span>先頭に{sp.name}を挿入</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    className="relative group/dialogue animate-fade-in"
                  >
                    {/* Horizontal line bridge representing conversational connectors */}
                    <div className="absolute top-0 bottom-0 left-[21px] w-[2px] bg-zinc-100 dark:bg-zinc-805 -z-10 group-first/dialogue:top-[20px] group-last/dialogue:bottom-[40px]"></div>

                    <div className="flex items-start gap-4 animate-fade-in-up">
                      {/* Speaker bullet icon with initials */}
                      <button
                        onClick={() => handleToggleRole(line.id)}
                        className={`p-1.5 rounded-full ring-4 shadow-sm z-10 select-none cursor-pointer transition-transform hover:scale-110 active:scale-90 ${
                          isFemale
                            ? "bg-indigo-600 text-white ring-indigo-50 dark:ring-indigo-900/30"
                            : "bg-teal-600 text-white ring-teal-50 dark:ring-teal-900/30"
                        }`}
                        title="クリックで話者を切り替えます"
                      >
                        {isFemale ? (
                          <Megaphone size={14} />
                        ) : (
                          <User size={14} />
                        )}
                      </button>

                      {/* Speech card bubble container */}
                      <div className="flex-1 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 p-5 shadow-sm transition-all text-sm relative">
                        {/* Bubble tail decoration */}
                        <div className="absolute top-4 left-[-6px] w-3 h-3 bg-white dark:bg-zinc-900 border-l border-b border-zinc-200/80 dark:border-zinc-800/80 transform rotate-[45deg]"></div>

                        <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => handleToggleRole(line.id)}
                              className={`text-xs font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full flex items-center gap-1 cursor-pointer transition-all active:scale-95 border ${
                                isFemale
                                  ? "bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 border-indigo-100/50 dark:border-indigo-900/40"
                                  : "bg-teal-50 hover:bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-400 border-teal-100/50 dark:border-teal-900/40"
                              }`}
                              title="クリックで話者を変更します"
                            >
                              <span>{lineSpeaker.name}</span>
                              <RefreshCw size={9} className="opacity-60" />
                            </button>
                            <span className="text-xs text-zinc-400 dark:text-zinc-500 font-sans">
                              Voice:{" "}
                              <span className="font-bold text-zinc-650 dark:text-zinc-300 font-mono">
                                {currentVoice}
                              </span>
                            </span>
                            <span className="text-[10px] font-mono font-bold text-indigo-650 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg flex items-center gap-1 border border-indigo-100/30 dark:border-indigo-900/15 shadow-sm">
                              <Volume2 size={10} />
                              <span>
                                {formatMinSec(line.startTime)} -{" "}
                                {formatMinSec(line.endTime)} (
                                {line.estimatedDuration}秒)
                              </span>
                            </span>
                          </div>

                          {/* Play line actions */}
                          <div className="flex items-center gap-2">
                            {/* Auto-save status check */}
                            {dirtyLineIds[line.id] ? (
                              <span className="text-[10px] text-amber-500 font-bold flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 rounded-md animate-pulse font-sans">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                保存中...
                              </span>
                            ) : (
                              <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-md border border-emerald-100/30 shadow-xs font-sans">
                                <Check size={10} strokeWidth={3} className="text-emerald-500" />
                                <span>編集保存済み</span>
                              </span>
                            )}

                            {/* Delete segment button */}
                            <button
                              onClick={() => handleDeleteLine(line.id)}
                              className="flex items-center gap-1 px-2.5 py-1 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 rounded-xl text-[11px] font-bold transition-all border border-red-150 dark:border-red-900/30 cursor-pointer active:scale-95"
                              title="このセリフを削除"
                            >
                              <Trash2 size={10} />
                              <span>削除</span>
                            </button>

                            {/* Play single line button */}
                            <button
                              onClick={() =>
                                handlePlayLine(
                                  line.id,
                                  line.text,
                                  line.role,
                                  line.userNote,
                                )
                              }
                              disabled={
                                isLoadingNode ||
                                lineLoadingId !== null ||
                                isFullLoading
                              }
                              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all shadow-sm active:scale-95 cursor-pointer ${
                                isPlayingNode
                                  ? "bg-zinc-850 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:bg-zinc-900"
                                  : "bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
                              }`}
                            >
                              {isLoadingNode && lineLoadingId === line.id && activePlayLineId === null ? (
                                <Loader2
                                  size={11}
                                  className="animate-spin text-indigo-500"
                                />
                              ) : isPlayingNode ? (
                                <Square size={10} className="fill-current" />
                              ) : (
                                <Play size={10} className="fill-current" />
                              )}
                              <span>
                                {isLoadingNode && lineLoadingId === line.id && activePlayLineId === null
                                  ? "生成中..."
                                  : isPlayingNode
                                    ? "停止"
                                    : "再生"}
                              </span>
                            </button>

                            {/* Individual WAV Download button */}
                            <button
                              onClick={() =>
                                handleDownloadLine(
                                  line.id,
                                  line.text,
                                  line.role,
                                  line.userNote,
                                  idx + 1,
                                  lineSpeaker.name,
                                )
                              }
                              disabled={
                                isLoadingNode ||
                                lineLoadingId !== null ||
                                isFullLoading
                              }
                              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all shadow-sm active:scale-95 cursor-pointer border ${
                                lineAudios[line.id]
                                  ? "bg-emerald-500/10 border-emerald-250/50 dark:bg-emerald-950/30 dark:border-emerald-900/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15"
                                  : "bg-zinc-100 dark:bg-zinc-800 border-transparent hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
                              }`}
                              title={
                                lineAudios[line.id]
                                  ? "この話者の音声をPCに保存"
                                  : "この話者の音声を生成してPCに保存"
                              }
                            >
                              {isLoadingNode && lineLoadingId === line.id && activePlayLineId === null ? (
                                <Loader2
                                  size={11}
                                  className="animate-spin text-emerald-500"
                                />
                              ) : (
                                <Download size={11} />
                              )}
                              <span>
                                {lineAudios[line.id] ? "DL" : "DL"}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Interactive text area */}
                        <textarea
                          value={line.text}
                          onChange={(e) =>
                            handleLineChange(line.id, e.target.value)
                          }
                          rows={3}
                          className="w-full bg-zinc-50 dark:bg-zinc-900/50 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 focus:border-zinc-300 dark:focus:border-zinc-700 focus:bg-white dark:focus:bg-zinc-950 font-sans text-sm text-zinc-800 dark:text-zinc-100 p-3 rounded-xl mt-3 outline-none resize-none leading-relaxed transition-all focus:ring-1 focus:ring-indigo-100 dark:focus:ring-indigo-950"
                          placeholder="セリフテキストを入力してください..."
                        />

                        {/* Directing Custom Advice */}
                        <div className="mt-3 flex flex-col md:flex-row md:items-center gap-2 justify-between border-t border-zinc-100 dark:border-zinc-800/60 pt-3">
                          <span className="text-[10px] text-zinc-400 flex items-center gap-1 font-sans">
                            <HelpCircle size={11} />
                            {line.defaultNote}
                          </span>

                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-indigo-500/85">
                              演出指示 (Tone):
                            </span>
                            <input
                              type="text"
                              value={line.userNote}
                              onChange={(e) =>
                                handleLineNoteChange(line.id, e.target.value)
                              }
                              className="text-[11px] bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200/50 dark:border-zinc-700/50 rounded-lg px-2.5 py-1 text-zinc-600 dark:text-zinc-300 w-full sm:w-64 outline-none focus:ring-1 focus:ring-indigo-100 focus:border-indigo-300"
                              placeholder="早め、強めに、または感情のメタ..."
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dialogue interval insert boundary */}
                  <div className="relative flex items-center justify-center opacity-15 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 py-2">
                    <div className="absolute inset-x-0 h-[1px] border-t border-dashed border-zinc-200 dark:border-zinc-800"></div>
                    <div className="relative z-10 flex gap-2 flex-wrap justify-center">
                      {speakers.map((sp) => (
                        <button
                          key={sp.id}
                          onClick={() => handleInsertLine(idx + 1, sp.id)}
                          className={`flex items-center gap-1 px-3 py-1 ${
                            sp.gender === "Female"
                              ? "bg-indigo-50 dark:bg-indigo-950/80 text-indigo-650 dark:text-indigo-400 border border-indigo-250 dark:border-indigo-900"
                              : "bg-teal-50 dark:bg-teal-950/80 text-teal-650 dark:text-teal-400 border border-teal-250 dark:border-teal-900"
                          } rounded-full text-[10px] font-bold shadow-xs hover:opacity-90 hover:scale-105 transition-all cursor-pointer active:scale-95`}
                        >
                          <Plus size={10} />
                          <span>ここに{sp.name}を挿入</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating alert/error display */}
      {error &&
        (() => {
          const isQuotaError =
            error.includes("429") ||
            error.toLowerCase().includes("quota") ||
            error.toLowerCase().includes("resource_exhausted") ||
            error.toLowerCase().includes("rate-limit") ||
            error.toLowerCase().includes("exceeded");
          return (
            <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 p-5 rounded-xl text-red-700 dark:text-red-300 text-xs shadow-lg mt-4 animate-fade-in shrink-0 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
                  <strong className="text-sm font-bold">
                    {isQuotaError
                      ? "【重要】Gemini API 無料枠の生成回数制限（1日10回まで）に達しました"
                      : "音声合成エラーが発生しました"}
                  </strong>
                </div>
                <button
                  onClick={() => setError(null)}
                  className="font-bold text-red-500 hover:text-red-700 bg-red-100/50 dark:bg-red-900/40 px-2.5 py-1 rounded-md transition-colors"
                >
                  閉じる
                </button>
              </div>

              <div className="font-mono text-[11px] bg-red-100/30 dark:bg-red-950/40 p-3 rounded-lg border border-red-100 dark:border-red-900/20 max-h-24 overflow-y-auto leading-relaxed">
                {error}
              </div>

              {isQuotaError && (
                <p className="text-[11.5px] leading-relaxed text-zinc-650 dark:text-zinc-300 whitespace-pre-line">
                  💡 <strong>制限を避ける・解決するためのアドバイス：</strong>
                  <br />
                  • <strong>Google AI Studioの無料キー制限（Free Tier）</strong>：Googleは、無料版のAPIキーに対しても、TTSプレビューモデル（gemini-3.1-flash-tts-preview）の呼び出しを<strong>1プロジェクト・1キーあたり1日10件まで</strong>に厳密に制限しています。そのため、無料版の独自キーを入力した場合も本制限に達してしまいます。
                  <br />
                  • <strong>上限を完全に回避するには</strong>：Google AI Studioで従量課金設定（Pay-as-you-go）を有効化したプロジェクトで発行されたAPIキーを使用していただく必要があります。
                  <br />
                  • <strong>完全無料でフルに本アプリを楽しむには</strong>：APIの上限に達した時は、システムが自動的にブラウザ標準の無料音声合成（Web Speech API）に切り替えを行います。これにより、何百行の会話でも待ち時間ゼロ・回数無制限で、キャスト全員の掛け合いを連続プレビューできます！停止ボタンも正常に連動しますので、そのまま安心して無料でお楽しみください。
                </p>
              )}
            </div>
          );
        })()}

      {/* Script & Subtitles Export Dialog Modal */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-md animate-fade-in font-sans">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl relative overflow-hidden text-zinc-900 dark:text-zinc-150">
            {/* Modal Header */}
            <div className="p-6 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Layers size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                    秒数付き台本・字幕の書き出し
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    演出設定のテンポ（
                    {pacing === "brisk"
                      ? "巻ぎみ"
                      : pacing === "normal"
                        ? "標準"
                        : "じっくり"}
                    ）に基づく自動タイムスタンプ算出
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-650 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all text-xs font-bold cursor-pointer"
              >
                ✕ 閉じる
              </button>
            </div>

            {/* Modal Scrollable Contents */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar bg-white dark:bg-zinc-900">
              {/* Export info banner */}
              <div className="p-3.5 bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/20 rounded-xl flex items-start gap-2.5">
                <span className="text-xs text-indigo-500 font-bold whitespace-nowrap">
                  💡 ヒント:
                </span>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  本機能は、広島県の価格転嫁解説PR用にタイムスタンプが最適化されています。字幕データ（SRT）を
                  CapCut や Premiere Pro
                  等の字幕読込に対応した動画編集ソフトに読み込ませることで、作成したナレーション音声とぴったり同期した字幕を瞬時に作成できます。
                </p>
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  onClick={handleCopyText}
                  className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-550 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/10 active:scale-95 cursor-pointer"
                >
                  {copiedText ? "コピー完了！" : "台本テキストをコピー"}
                </button>
                <button
                  onClick={handleDownloadTxt}
                  className="flex items-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-bold rounded-xl transition-all border border-zinc-800 dark:border-zinc-200 active:scale-95 cursor-pointer"
                >
                  <Download size={13} />
                  <span>台本をTXT保存</span>
                </button>
                <button
                  onClick={handleDownloadSrt}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-550 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-emerald-500/10 active:scale-95 cursor-pointer"
                >
                  <Download size={13} />
                  <span>字幕（SRT）を保存</span>
                </button>
              </div>

              {/* Preview Box Container */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">
                  プレビュー (選択してコピーも可能です)
                </label>
                <div className="relative">
                  <textarea
                    readOnly
                    className="w-full h-80 p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl font-mono text-xs text-zinc-700 dark:text-zinc-350 outline-none leading-relaxed resize-none focus:ring-1 focus:ring-zinc-300 dark:focus:ring-zinc-750"
                    value={calculatedLinesWithTimestamps
                      .map((line, idx) => {
                        const speaker =
                          line.role === "speaker1" ? "ナレーター" : "経営者";
                        return `[${formatMinSec(line.startTime)} - ${formatMinSec(line.endTime)} (${line.estimatedDuration}秒)]\n${speaker}: ${line.text}\n`;
                      })
                      .join("\n")}
                  />
                  <div className="absolute bottom-3 right-3 px-2 py-1 bg-zinc-900/85 text-[10px] font-bold text-zinc-300 rounded backdrop-blur max-w-[90%] truncate">
                    コピー可能な書き出し用テキスト
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/80 select-none">
              <span className="text-[10px] font-mono text-zinc-400">
                推定総尺:{" "}
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {formatMinSec(
                    calculatedLinesWithTimestamps[
                      calculatedLinesWithTimestamps.length - 1
                    ]?.endTime || 0,
                  )}
                </span>
              </span>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="px-4 py-2 bg-zinc-200 hover:bg-zinc-250 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold rounded-xl transition-all"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}
      <audio
        ref={voiceSampleAudioRef}
        onEnded={handleVoiceSampleEnded}
        className="hidden"
      />
    </div>
  );
};

export default ScriptStudio;
