import "./storage";
import React, { useState, useEffect } from "react";
import {
  Calendar,
  TrendingUp,
  MessageSquare,
  Plus,
  Check,
  X,
} from "lucide-react";

const ResolutionTracker = () => {
  const [resolutions, setResolutions] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [currentUpdate, setCurrentUpdate] = useState("");
  const [loading, setLoading] = useState(true);
  const [aiThinking, setAiThinking] = useState(false);
  const [setupMode, setSetupMode] = useState(true);
  const [newResolution, setNewResolution] = useState({
    title: "",
    target: "",
    type: "quantitative",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const resData = await window.storage.get("resolutions-2026");
      const updData = await window.storage.get("updates-2026");

      if (resData) {
        setResolutions(JSON.parse(resData.value));
        setSetupMode(false);
      }
      if (updData) {
        setUpdates(JSON.parse(updData.value));
      }
    } catch (error) {
      console.log("No existing data, starting fresh");
    }
    setLoading(false);
  };

  const saveResolutions = async (data) => {
    try {
      await window.storage.set("resolutions-2026", JSON.stringify(data));
    } catch (error) {
      console.error("Failed to save resolutions:", error);
    }
  };

  const saveUpdates = async (data) => {
    try {
      await window.storage.set("updates-2026", JSON.stringify(data));
    } catch (error) {
      console.error("Failed to save updates:", error);
    }
  };

  const addResolution = () => {
    if (newResolution.title && newResolution.target && resolutions.length < 4) {
      const resolution = {
        id: Date.now(),
        ...newResolution,
        createdAt: new Date().toISOString(),
        progress: 0,
      };
      const updated = [...resolutions, resolution];
      setResolutions(updated);
      saveResolutions(updated);
      setNewResolution({ title: "", target: "", type: "quantitative" });
    }
  };

  const removeResolution = (id) => {
    const updated = resolutions.filter((r) => r.id !== id);
    setResolutions(updated);
    saveResolutions(updated);
  };

  const finishSetup = () => {
    if (resolutions.length >= 3) {
      setSetupMode(false);
    }
  };

  const processUpdate = async () => {
    if (!currentUpdate.trim()) return;

    setAiThinking(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: `You are an encouraging AI coach helping someone track their New Year's resolutions. 

Here are their resolutions:
${resolutions.map((r) => `- ${r.title} (Goal: ${r.target})`).join("\n")}

Previous updates history:
${updates
  .slice(-5)
  .map((u) => `- ${u.userText} (${u.date})`)
  .join("\n")}

User's latest update: "${currentUpdate}"

Analyze this update and respond with ONLY a JSON object (no markdown, no preamble) with this structure:
{
  "analysis": "Brief analysis of what they shared",
  "feedback": "Encouraging, specific feedback about their progress",
  "suggestions": "1-2 actionable suggestions for next week",
  "tone": "celebratory/encouraging/supportive",
  "affectedResolutions": [array of resolution titles that this update relates to]
}`,
            },
          ],
        }),
      });

      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      // Get the response data
      const data = await response.json();
      console.log("Response data:", data);

      // Check if the response is an error
      if (!response.ok) {
        console.error("API Error:", data);
        throw new Error(
          data.error?.message || data.message || `API Error: ${response.status}`
        );
      }

      // Check if we have the expected content structure
      if (
        !data.content ||
        !Array.isArray(data.content) ||
        data.content.length === 0
      ) {
        console.error("Unexpected response structure:", data);
        throw new Error("Invalid response from AI: missing content");
      }

      // Check if the first content item has text
      if (!data.content[0].text) {
        console.error("No text in response:", data.content[0]);
        throw new Error("Invalid response from AI: missing text content");
      }

      const aiText = data.content[0].text;
      console.log("AI text response:", aiText);

      const cleanText = aiText.replace(/```json|```/g, "").trim();

      let aiResponse;
      try {
        aiResponse = JSON.parse(cleanText);
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        console.error("Text that failed to parse:", cleanText);
        throw new Error("Failed to parse AI response as JSON");
      }

      const newUpdate = {
        id: Date.now(),
        date: new Date().toISOString(),
        userText: currentUpdate,
        aiResponse: aiResponse,
        week: getWeekNumber(new Date()),
      };

      const updatedList = [...updates, newUpdate];
      setUpdates(updatedList);
      saveUpdates(updatedList);
      setCurrentUpdate("");
    } catch (error) {
      console.error("Full error:", error);
      alert(
        `Failed to process update: ${error.message}\n\nCheck the browser console for details.`
      );
    }

    setAiThinking(false);
  };

  const getWeekNumber = (date) => {
    const start = new Date(date.getFullYear(), 0, 1);
    const diff = date - start;
    return Math.ceil(diff / (7 * 24 * 60 * 60 * 1000));
  };

  const resetData = async () => {
    if (
      confirm("Are you sure you want to reset all data? This cannot be undone.")
    ) {
      try {
        await window.storage.delete("resolutions-2026");
        await window.storage.delete("updates-2026");
        setResolutions([]);
        setUpdates([]);
        setSetupMode(true);
      } catch (error) {
        console.error("Failed to reset:", error);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Loading your resolutions...</div>
      </div>
    );
  }

  if (setupMode) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-8">
            <h1 className="text-3xl font-light mb-2">2026 Resolutions</h1>
            <p className="text-gray-600 mb-8">
              Set 3-4 resolutions you want to achieve this year
            </p>

            <div className="space-y-6 mb-8">
              {resolutions.map((res) => (
                <div
                  key={res.id}
                  className="flex items-start gap-3 p-4 bg-gray-50 rounded"
                >
                  <Check className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="font-medium">{res.title}</div>
                    <div className="text-sm text-gray-600">{res.target}</div>
                  </div>
                  <button
                    onClick={() => removeResolution(res.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>

            {resolutions.length < 4 && (
              <div className="space-y-4 mb-6">
                <input
                  type="text"
                  placeholder="Resolution title (e.g., Exercise regularly)"
                  value={newResolution.title}
                  onChange={(e) =>
                    setNewResolution({
                      ...newResolution,
                      title: e.target.value,
                    })
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="Target (e.g., 3 workouts per week)"
                  value={newResolution.target}
                  onChange={(e) =>
                    setNewResolution({
                      ...newResolution,
                      target: e.target.value,
                    })
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded focus:outline-none focus:border-blue-500"
                />
                <select
                  value={newResolution.type}
                  onChange={(e) =>
                    setNewResolution({ ...newResolution, type: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded focus:outline-none focus:border-blue-500"
                >
                  <option value="quantitative">
                    Quantitative (measurable numbers)
                  </option>
                  <option value="qualitative">
                    Qualitative (habit/mindset)
                  </option>
                </select>
                <button
                  onClick={addResolution}
                  className="w-full px-4 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Add Resolution
                </button>
              </div>
            )}

            {resolutions.length >= 3 && (
              <button
                onClick={finishSetup}
                className="w-full px-4 py-3 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Start Tracking
              </button>
            )}

            <p className="text-sm text-gray-500 mt-4 text-center">
              {resolutions.length}/4 resolutions added (minimum 3 required)
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-8 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-light">Your 2026 Resolutions</h1>
            <button
              onClick={resetData}
              className="text-sm text-gray-500 hover:text-red-600"
            >
              Reset
            </button>
          </div>

          <div className="grid gap-4 mb-8">
            {resolutions.map((res) => (
              <div key={res.id} className="p-4 border border-gray-200 rounded">
                <div className="flex items-start gap-3">
                  <TrendingUp className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
                  <div className="flex-1">
                    <h3 className="font-medium mb-1">{res.title}</h3>
                    <p className="text-sm text-gray-600">{res.target}</p>
                    <span className="text-xs text-gray-500 mt-2 inline-block">
                      {res.type === "quantitative"
                        ? "Measurable"
                        : "Qualitative"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t pt-6">
            <h2 className="text-xl font-light mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Weekly Update
            </h2>
            <textarea
              value={currentUpdate}
              onChange={(e) => setCurrentUpdate(e.target.value)}
              placeholder="Share your progress... Examples:&#10;• 'I went to the gym 3 times this week'&#10;• 'Haven't meditated in 5 days, feeling stressed'&#10;• 'Read 2 books this month, feeling great!'"
              className="w-full px-4 py-3 border border-gray-200 rounded focus:outline-none focus:border-blue-500 min-h-32 resize-none"
              disabled={aiThinking}
            />
            <button
              onClick={processUpdate}
              disabled={aiThinking || !currentUpdate.trim()}
              className="mt-4 w-full px-4 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {aiThinking ? (
                <>Processing...</>
              ) : (
                <>
                  <MessageSquare className="w-5 h-5" />
                  Get AI Feedback
                </>
              )}
            </button>
          </div>
        </div>

        {updates.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm p-8">
            <h2 className="text-xl font-light mb-6">Update History</h2>
            <div className="space-y-6">
              {updates
                .slice()
                .reverse()
                .map((update) => (
                  <div
                    key={update.id}
                    className="border-l-4 border-blue-600 pl-4"
                  >
                    <div className="text-sm text-gray-500 mb-2">
                      Week {update.week} •{" "}
                      {new Date(update.date).toLocaleDateString()}
                    </div>
                    <div className="mb-3">
                      <span className="font-medium">You: </span>
                      <span className="text-gray-700">{update.userText}</span>
                    </div>
                    <div className="bg-blue-50 p-4 rounded space-y-2">
                      <div>
                        <span className="font-medium text-blue-900">
                          Analysis:{" "}
                        </span>
                        <span className="text-gray-700">
                          {update.aiResponse.analysis}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-blue-900">
                          Feedback:{" "}
                        </span>
                        <span className="text-gray-700">
                          {update.aiResponse.feedback}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-blue-900">
                          Next Steps:{" "}
                        </span>
                        <span className="text-gray-700">
                          {update.aiResponse.suggestions}
                        </span>
                      </div>
                      {update.aiResponse.affectedResolutions &&
                        update.aiResponse.affectedResolutions.length > 0 && (
                          <div className="text-sm text-gray-600 mt-2">
                            Related:{" "}
                            {update.aiResponse.affectedResolutions.join(", ")}
                          </div>
                        )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResolutionTracker;
