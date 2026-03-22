/**
 * ASHEN SCUMM ENGINE
 * DialogueEngine — Branching dialogue tree runner.
 *
 * Dialogue tree JSON format:
 * {
 *   "id": "dave_intro",
 *   "nodes": {
 *     "start": {
 *       "speaker": "old_man",
 *       "text":    "You look lost, kid.",
 *       "voice":   "vo_dave_intro_01",
 *       "next":    "dave_reply"
 *     },
 *     "dave_reply": {
 *       "speaker": "dave",
 *       "choices": [
 *         { "text": "I know exactly where I am.", "next": "branch_confident" },
 *         { "text": "Yeah... I'm lost.",          "next": "branch_honest"    },
 *         { "text": "[Leave]",                    "next": null               }
 *       ]
 *     },
 *     "branch_confident": { "speaker": "old_man", "text": "Hmph.", "next": null },
 *     "branch_honest":    { "speaker": "old_man", "text": "At least you're honest.", "next": null }
 *   },
 *   "startNode": "start"
 * }
 */
export class DialogueEngine {
  constructor(bus, soundPlayer) {
    this._bus    = bus;
    this._sfx    = soundPlayer;
    this._tree   = null;
    this._node   = null;
    this._active = false;
    this._onChoice = null;   // called when player must choose
    this._onLine   = null;   // called when a line is presented
    this._onEnd    = null;   // called when dialogue ends
  }

  get isActive() { return this._active; }

  /**
   * Start a dialogue tree.
   * @param {object} tree - JSON dialogue tree
   * @param {object} hooks - { onLine, onChoice, onEnd }
   */
  async start(tree, { onLine, onChoice, onEnd } = {}) {
    this._tree     = tree;
    this._active   = true;
    this._onLine   = onLine;
    this._onChoice = onChoice;
    this._onEnd    = onEnd;
    this._bus.emit('dialogue:start', { id: tree.id });
    await this._processNode(tree.startNode ?? 'start');
  }

  async _processNode(nodeId) {
    if (!nodeId || !this._tree || !this._active) {
      this._endDialogue();
      return;
    }

    const node = this._tree.nodes[nodeId];
    if (!node) { this._endDialogue(); return; }

    this._node = node;

    if (node.choices) {
      // Choice node — present options, wait for selection
      this._bus.emit('dialogue:choice', { choices: node.choices, speaker: node.speaker });
      const chosen = await new Promise(res => {
        this._resolveChoice = res;
        this._onChoice?.({ choices: node.choices, speaker: node.speaker, select: res });
      });
      this._resolveChoice = null;
      await this._processNode(chosen?.next ?? null);
    } else {
      // Line node
      this._bus.emit('dialogue:line', { speaker: node.speaker, text: node.text, voice: node.voice });
      await this._showLine(node);
      await this._processNode(node.next ?? null);
    }
  }

  async _showLine(node) {
    // Play voice if present
    if (node.voice && this._sfx) {
      await this._sfx.speak(node.voice);
    } else {
      // Default timing based on text length
      const duration = Math.max(1500, node.text?.length * 55 ?? 2000);
      await new Promise(r => setTimeout(r, duration));
    }
    await new Promise(r => { this._onLine?.({ ...node, advance: r }) ?? r(); });
  }

  /** Player selects a dialogue choice (by index or choice object). */
  choose(choiceOrIndex) {
    if (!this._resolveChoice) return;
    const choices = this._node?.choices ?? [];
    const ch = typeof choiceOrIndex === 'number' ? choices[choiceOrIndex] : choiceOrIndex;
    this._resolveChoice(ch);
  }

  _endDialogue() {
    this._active = false;
    this._tree   = null;
    this._node   = null;
    this._bus.emit('dialogue:end');
    this._onEnd?.();
  }

  skip() { this._endDialogue(); }
}
