import React, { Suspense, lazy, useEffect, useId, useState } from 'react';
import { Check, Eye, RotateCcw, RotateCw, Volume2, X } from 'lucide-react';
import { AppLanguage, MatrixCell, QuestionItem } from '../types/knowiq';
import { speakText } from '../utils/speech';
import {
  BalanceScaleBoard,
  GroupSortBoard,
  LogicDeductionBoard,
  RoverPathBoard,
  RuleSwitchBoard,
  SentenceBuildBoard,
  StroopSprintBoard,
} from './InteractiveMechanics';
import { AppErrorBoundary } from './AppErrorBoundary';
import { SpatialStudioLoader } from './LoadingTransitions';
import {
  ChimpTestBoard,
  CubeNetBoard,
  DigitSpanBoard,
  DominoSequenceBoard,
  FeatureMatchBoard,
  NumberMatrixBoard,
  SymbolAlgebraBoard,
} from './IqPuzzleBoards';
import {
  CorsiSpanBoard,
  FlankerArrowsBoard,
  GearTrainBoard,
  GoNoGoBoard,
  PaperFoldBoard,
  SpatialAdditionBoard,
  SwitchCodeBoard,
  TowerOfLondonBoard,
  TrailMakingBoard,
  VisualNBackBoard,
  WaterLevelBoard,
} from './IqExtraPuzzleBoards';

const Object3DPuzzleStage = lazy(() =>
  import('./Object3DPuzzleStage').then((m) => ({ default: m.Object3DPuzzleStage }))
);

const CELL_COLORS = ['#5B3CF5', '#0D9488', '#D97706'];
const CELL_COLORS_LIGHT = ['#856DFC', '#2DD4BF', '#FBBF24'];
const CELL_COLORS_DEEP = ['#4325C8', '#0F766E', '#B45309'];
const PAIR_BADGE_COLORS = [
  'bg-[#5B3CF5] text-white',
  'bg-emerald-600 text-white',
  'bg-amber-500 text-[#111318]',
  'bg-sky-600 text-white',
];

export const MatrixCellSvg: React.FC<{ cell: MatrixCell; size?: number }> = ({ cell, size = 56 }) => {
  const uid = useId().replace(/:/g, '');
  const idx = cell.colorIndex % CELL_COLORS.length;
  const color = CELL_COLORS[idx];
  const colorLight = CELL_COLORS_LIGHT[idx];
  const colorDeep = CELL_COLORS_DEEP[idx];
  const patternId = `mx_str_${uid}`;
  const gradId = `mx_grd_${uid}`;

  const renderShape = (cx: number, cy: number, r: number, key: number) => {
    const fillAttr =
      cell.fill === 'solid'
        ? `url(#${gradId})`
        : cell.fill === 'striped'
          ? `url(#${patternId})`
          : 'none';
    const strokeAttr = cell.fill === 'solid' ? colorDeep : color;
    const strokeWidth = cell.fill === 'solid' ? 1.4 : 2.4;

    if (cell.shape === 'circle') {
      return (
        <g key={key}>
          {cell.fill !== 'outline' && (
            <circle cx={cx} cy={cy + 1.1} r={r} fill="rgba(15,23,42,0.12)" />
          )}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill={fillAttr}
            stroke={strokeAttr}
            strokeWidth={strokeWidth}
          />
          {cell.fill === 'solid' && (
            <ellipse
              cx={cx - r * 0.22}
              cy={cy - r * 0.34}
              rx={r * 0.34}
              ry={r * 0.16}
              fill="rgba(255,255,255,0.34)"
            />
          )}
        </g>
      );
    }
    if (cell.shape === 'square') {
      return (
        <g key={key}>
          {cell.fill !== 'outline' && (
            <rect
              x={cx - r}
              y={cy - r + 1.2}
              width={r * 2}
              height={r * 2}
              rx={3.5}
              fill="rgba(15,23,42,0.12)"
            />
          )}
          <rect
            x={cx - r}
            y={cy - r}
            width={r * 2}
            height={r * 2}
            rx={3.5}
            fill={fillAttr}
            stroke={strokeAttr}
            strokeWidth={strokeWidth}
          />
          {cell.fill === 'solid' && (
            <line
              x1={cx - r + 3.5}
              y1={cy - r + 2.2}
              x2={cx + r - 3.5}
              y2={cy - r + 2.2}
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          )}
        </g>
      );
    }
    if (cell.shape === 'triangle') {
      const pts = `${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}`;
      const shadowPts = `${cx},${cy - r + 1.2} ${cx + r},${cy + r + 1.2} ${cx - r},${cy + r + 1.2}`;
      return (
        <g key={key}>
          {cell.fill !== 'outline' && (
            <polygon points={shadowPts} fill="rgba(15,23,42,0.12)" strokeLinejoin="round" />
          )}
          <polygon
            points={pts}
            fill={fillAttr}
            stroke={strokeAttr}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        </g>
      );
    }
    const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
    const shadowPts = `${cx},${cy - r + 1.2} ${cx + r},${cy + 1.2} ${cx},${cy + r + 1.2} ${cx - r},${cy + 1.2}`;
    return (
      <g key={key}>
        {cell.fill !== 'outline' && (
          <polygon points={shadowPts} fill="rgba(15,23,42,0.12)" strokeLinejoin="round" />
        )}
        <polygon
          points={pts}
          fill={fillAttr}
          stroke={strokeAttr}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      </g>
    );
  };

  const positions =
    cell.count === 1
      ? [[32, 32]]
      : cell.count === 2
        ? [
            [21, 32],
            [43, 32],
          ]
        : [
            [32, 19],
            [20, 43],
            [44, 43],
          ];
  const radius = cell.count === 1 ? 15 : cell.count === 2 ? 10 : 8.5;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colorLight} />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={colorDeep} />
        </linearGradient>
        <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill={color} fillOpacity="0.08" />
          <line x1="0" y1="0" x2="0" y2="6" stroke={color} strokeWidth="2.8" />
        </pattern>
      </defs>
      <g transform={`rotate(${cell.rotationDeg} 32 32)`}>
        {positions.map(([cx, cy], idx) => renderShape(cx, cy, radius, idx))}
      </g>
    </svg>
  );
};

export const PolyominoSvg: React.FC<{
  cells: [number, number][];
  size?: number;
  highlightColor?: string;
}> = ({ cells, size = 64, highlightColor = '#5B3CF5' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `poly_g_${uid}`;
  const maxX = Math.max(2, ...cells.map((c) => c[0]));
  const maxY = Math.max(2, ...cells.map((c) => c[1]));
  const dim = Math.max(maxX, maxY) + 1;
  const pad = 6;
  const cellSize = (64 - pad * 2) / dim;
  const blockW = cellSize - 3;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="48%" stopColor={highlightColor} stopOpacity="0" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      {cells.map(([x, y], idx) => {
        const bx = pad + x * cellSize + 1.5;
        const by = pad + y * cellSize + 1.5;
        return (
          <g key={idx}>
            <rect
              x={bx}
              y={by + 1.6}
              width={blockW}
              height={blockW}
              rx={3.8}
              fill="rgba(15,23,42,0.18)"
            />
            <rect
              x={bx}
              y={by}
              width={blockW}
              height={blockW}
              rx={3.8}
              fill={highlightColor}
            />
            <rect
              x={bx}
              y={by}
              width={blockW}
              height={blockW}
              rx={3.8}
              fill={`url(#${gradId})`}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="0.9"
            />
            <line
              x1={bx + 3}
              y1={by + 1.8}
              x2={bx + blockW - 3}
              y2={by + 1.8}
              stroke="rgba(255,255,255,0.46)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
};

export interface QuestionAnswerState {
  selectedMcqIndex: number | null;
  selectedGridIndices: number[];
  selectedOrderList: string[];
  selectedPairs: Record<number, number>;
  selectedBalanceChips: number[];
  logicGridMarks: Record<string, 'yes' | 'no'>;
  selectedPathTarget: number | null;
  selectedGroupIndices: number[];
  chimpOrder: number[];
  digitInput: string;
  selectedTileIndex: number | null;
  corsiOrder: number[];
  spatialSelection: number[];
  goNoGoScore: string;
  tolPegsKey: string;
  tolMoves: number;
  trailOrder: string[];
}

export const QuestionInteractiveArea: React.FC<{
  question: QuestionItem;
  answerState: QuestionAnswerState;
  onChange: (next: QuestionAnswerState) => void;
  disabled: boolean;
  memoryFlashVisible: boolean;
  memoryFlashProgress?: number;
  memoryPeeksRemaining?: number;
  onReplayMemoryFlash: () => void;
  language?: AppLanguage;
}> = ({
  question,
  answerState,
  onChange,
  disabled,
  memoryFlashVisible,
  memoryFlashProgress = 100,
  memoryPeeksRemaining,
  onReplayMemoryFlash,
  language = 'en',
}) => {
  const [activeLeftPair, setActiveLeftPair] = useState<number | null>(null);
  const [previewRotated, setPreviewRotated] = useState(false);
  const payload = question.visualPayload;

  useEffect(() => {
    setActiveLeftPair(null);
    setPreviewRotated(false);
  }, [question.id]);

  // Auto-animate rotation proof when feedback is revealed
  useEffect(() => {
    if (disabled && question.type === 'ROTATION_CHOICE') {
      const t = window.setTimeout(() => setPreviewRotated(true), 120);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [disabled, question.type]);

  if (question.type === 'DOMINO_SEQUENCE' && payload?.kind === 'DominoSequence') {
    return (
      <DominoSequenceBoard
        question={question}
        mode={payload.mode}
        tiles={payload.tiles}
        optionTiles={payload.optionTiles}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'NUMBER_MATRIX' && payload?.kind === 'NumberMatrix') {
    return (
      <NumberMatrixBoard
        question={question}
        mode={payload.mode}
        cells={payload.cells}
        cols={payload.cols}
        equationParts={payload.equationParts}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'SYMBOL_ALGEBRA' && payload?.kind === 'SymbolAlgebra') {
    return (
      <SymbolAlgebraBoard
        question={question}
        equations={payload.equations}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'CHIMP_TEST' && payload?.kind === 'ChimpTest') {
    return (
      <ChimpTestBoard
        questionId={question.id}
        gridCols={payload.gridCols}
        gridRows={payload.gridRows}
        positions={payload.positions}
        hideMode={payload.hideMode}
        flashMillis={payload.flashMillis}
        tappedOrder={answerState.chimpOrder}
        disabled={disabled}
        onChange={(nextOrder) => onChange({ ...answerState, chimpOrder: nextOrder })}
      />
    );
  }

  if (question.type === 'DIGIT_SPAN' && payload?.kind === 'DigitSpan') {
    return (
      <DigitSpanBoard
        questionId={question.id}
        digits={payload.digits}
        reverse={payload.reverse}
        stepMillis={payload.stepMillis}
        value={answerState.digitInput}
        disabled={disabled}
        onChange={(nextVal) => onChange({ ...answerState, digitInput: nextVal })}
      />
    );
  }

  if (question.type === 'FEATURE_MATCH' && payload?.kind === 'FeatureMatch') {
    return (
      <FeatureMatchBoard
        mode={payload.mode}
        gridSize={payload.gridSize}
        leftCells={payload.leftCells}
        rightCells={payload.rightCells}
        changedIndex={payload.changedIndex}
        selectedTileIndex={answerState.selectedTileIndex}
        selectedMcqIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelectTile={(tileIdx) => onChange({ ...answerState, selectedTileIndex: tileIdx })}
        onSelectMcq={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'CUBE_NET' && payload?.kind === 'CubeNet') {
    return (
      <CubeNetBoard
        question={question}
        faces={payload.faces}
        cubeOptions={payload.cubeOptions}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'PAPER_FOLD' && payload?.kind === 'PaperFold') {
    return (
      <PaperFoldBoard
        question={question}
        folds={payload.folds}
        foldedPunches={payload.foldedPunches}
        optionHoleSets={payload.optionHoleSets}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'GEAR_TRAIN' && payload?.kind === 'GearTrain') {
    return (
      <GearTrainBoard
        question={question}
        gears={payload.gears}
        driverDir={payload.driverDir}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'SWITCH_CODE' && payload?.kind === 'SwitchCode') {
    return (
      <SwitchCodeBoard
        question={question}
        inputTokens={payload.inputTokens}
        outputOrder={payload.outputOrder}
        codeOptions={payload.codeOptions}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'CORSI_SPAN' && payload?.kind === 'CorsiSpan') {
    return (
      <CorsiSpanBoard
        questionId={question.id}
        gridSize={payload.gridSize}
        sequence={payload.sequence}
        reverse={payload.reverse}
        stepMillis={payload.stepMillis}
        tapped={answerState.corsiOrder}
        disabled={disabled}
        onChange={(nextOrder) => onChange({ ...answerState, corsiOrder: nextOrder })}
      />
    );
  }

  if (question.type === 'SPATIAL_ADDITION' && payload?.kind === 'SpatialAddition') {
    return (
      <SpatialAdditionBoard
        questionId={question.id}
        gridSize={payload.gridSize}
        gridA={payload.gridA}
        gridB={payload.gridB}
        expectedIndices={payload.expectedIndices}
        selected={answerState.spatialSelection}
        disabled={disabled}
        onChange={(next) => onChange({ ...answerState, spatialSelection: next })}
      />
    );
  }

  if (question.type === 'FLANKER_ARROWS' && payload?.kind === 'FlankerArrows') {
    return (
      <FlankerArrowsBoard
        question={question}
        arrows={payload.arrows}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'GO_NOGO' && payload?.kind === 'GoNoGo') {
    return (
      <GoNoGoBoard
        questionId={question.id}
        trials={payload.trials}
        stepMillis={payload.stepMillis}
        resultScore={answerState.goNoGoScore}
        disabled={disabled}
        onComplete={(scoreStr) => onChange({ ...answerState, goNoGoScore: scoreStr })}
      />
    );
  }

  if (question.type === 'TOWER_OF_LONDON' && payload?.kind === 'TowerOfLondon') {
    return (
      <TowerOfLondonBoard
        questionId={question.id}
        capacities={payload.capacities}
        startPegs={payload.startPegs}
        goalPegs={payload.goalPegs}
        minMoves={payload.minMoves}
        valueKey={answerState.tolPegsKey}
        disabled={disabled}
        onChange={(pegsKey, moves) =>
          onChange({ ...answerState, tolPegsKey: pegsKey, tolMoves: moves })
        }
      />
    );
  }

  if (question.type === 'TRAIL_MAKING' && payload?.kind === 'TrailMaking') {
    return (
      <TrailMakingBoard
        nodes={payload.nodes}
        expectedOrder={payload.expectedOrder}
        tappedLabels={answerState.trailOrder}
        disabled={disabled}
        onChange={(next) => onChange({ ...answerState, trailOrder: next })}
      />
    );
  }

  if (question.type === 'VISUAL_NBACK' && payload?.kind === 'VisualNBack') {
    return (
      <VisualNBackBoard
        question={question}
        gridSize={payload.gridSize}
        nBack={payload.nBack}
        frames={payload.frames}
        stepMillis={payload.stepMillis}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'WATER_LEVEL' && payload?.kind === 'WaterLevel') {
    return (
      <WaterLevelBoard
        question={question}
        tiltDeg={payload.tiltDeg}
        optionAnglesDeg={payload.optionAnglesDeg}
        selectedIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'BALANCE_SCALE' && payload?.kind === 'BalanceScale') {
    return (
      <BalanceScaleBoard
        leftExpression={payload.leftExpression}
        leftTargetWeight={payload.leftTargetWeight}
        rightBaseWeight={payload.rightBaseWeight}
        weightChips={payload.weightChips}
        maxChips={payload.maxChips}
        selectedChipIndices={answerState.selectedBalanceChips}
        disabled={disabled}
        onChange={(nextChips) => onChange({ ...answerState, selectedBalanceChips: nextChips })}
      />
    );
  }

  if (question.type === 'LOGIC_DEDUCTION' && payload?.kind === 'LogicDeduction') {
    return (
      <LogicDeductionBoard
        rowLabels={payload.rowLabels}
        colLabels={payload.colLabels}
        clues={payload.clues}
        solutionRowToCol={payload.solutionRowToCol}
        marks={answerState.logicGridMarks}
        disabled={disabled}
        onChange={(nextMarks) => onChange({ ...answerState, logicGridMarks: nextMarks })}
      />
    );
  }

  if (question.type === 'PATH_TRACE' && payload?.kind === 'PathTrace') {
    return (
      <RoverPathBoard
        gridSize={payload.gridSize}
        startIndex={payload.startIndex}
        startDir={payload.startDir}
        commands={payload.commands}
        targetIndex={payload.targetIndex}
        pathIndices={payload.pathIndices}
        blockedIndices={payload.blockedIndices}
        selectedTarget={answerState.selectedPathTarget}
        disabled={disabled}
        onChange={(nextTarget) => onChange({ ...answerState, selectedPathTarget: nextTarget })}
      />
    );
  }

  if (question.type === 'GROUP_SORT' && payload?.kind === 'GroupSort') {
    return (
      <GroupSortBoard
        groupTitle={payload.groupTitle}
        tiles={payload.tiles}
        correctIndices={payload.correctIndices}
        pickCount={payload.pickCount}
        selectedIndices={answerState.selectedGroupIndices}
        disabled={disabled}
        onChange={(nextIndices) => onChange({ ...answerState, selectedGroupIndices: nextIndices })}
      />
    );
  }

  if (question.type === 'OBJECT_3D_CHALLENGE' && payload?.kind === 'Object3DChallenge') {
    return (
      <AppErrorBoundary compact sectionName="Spatial Studio" resetKey={question.id}>
        <Suspense fallback={<SpatialStudioLoader />}>
          <Object3DPuzzleStage
            question={question}
            selectedIndex={answerState.selectedMcqIndex}
            disabled={disabled}
            onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
          />
        </Suspense>
      </AppErrorBoundary>
    );
  }

  if (question.type === 'RULE_SWITCH' && payload?.kind === 'RuleSwitch') {
    return (
      <RuleSwitchBoard
        activeRuleLabel={payload.activeRuleLabel}
        ruleShifted={payload.ruleShifted}
        previousRuleLabel={payload.previousRuleLabel}
        stimulus={payload.stimulus}
        bins={payload.bins}
        correctBinIndex={payload.correctBinIndex}
        selectedBinIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'STROOP_SPRINT' && payload?.kind === 'StroopSprint') {
    return (
      <StroopSprintBoard
        variant={payload.variant}
        instruction={payload.instruction}
        promptWord={payload.promptWord}
        inkColorHex={payload.inkColorHex}
        duelLeft={payload.duelLeft}
        duelRight={payload.duelRight}
        choices={payload.choices}
        correctChoiceIndex={payload.correctChoiceIndex}
        selectedChoiceIndex={answerState.selectedMcqIndex}
        disabled={disabled}
        onSelect={(idx) => onChange({ ...answerState, selectedMcqIndex: idx })}
      />
    );
  }

  if (question.type === 'SENTENCE_BUILD' && payload?.kind === 'SentenceBuild') {
    return (
      <SentenceBuildBoard
        modeLabel={payload.modeLabel}
        tokens={payload.tokens}
        expectedTokens={payload.expectedTokens}
        selectedTokens={answerState.selectedOrderList}
        isReverseRecall={payload.isReverseRecall}
        disabled={disabled}
        onChange={(next) => onChange({ ...answerState, selectedOrderList: next })}
      />
    );
  }

  if (question.type === 'PATTERN_MATRIX' && payload?.kind === 'MatrixGrid' && question.optionVisualCells) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 max-w-[252px] mx-auto p-3 rounded-2xl bg-[var(--kq-bg)]/80 border border-[var(--kq-border)]/80 shadow-[inset_0_1px_2px_rgba(20,21,26,0.05)]">
          {payload.cells.map((cell, idx) => {
            const isMissingSlot = !cell;
            const revealedCell = isMissingSlot && disabled ? question.optionVisualCells?.[question.correctIndex] : undefined;
            return (
              <div
                key={idx}
                className={`aspect-square rounded-xl border flex items-center justify-center transition-all duration-300 ${
                  revealedCell
                    ? 'kq-aha-pop bg-emerald-500/10 border-emerald-500/75 shadow-[0_0_20px_-6px_rgba(13,148,136,0.5)]'
                    : isMissingSlot
                      ? 'bg-[#5B3CF5]/[0.07] border-[#5B3CF5]/45 border-dashed'
                      : 'bg-[var(--kq-surface)] border-[var(--kq-border)]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_6px_rgba(20,21,26,0.04)]'
                }`}
              >
                {cell ? (
                  <MatrixCellSvg cell={cell} size={48} />
                ) : revealedCell ? (
                  <MatrixCellSvg cell={revealedCell} size={48} />
                ) : (
                  <span className="text-lg font-display font-bold text-[#5B3CF5] dark:text-violet-300">?</span>
                )}
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {question.optionVisualCells.map((cell, idx) => {
            const selected = answerState.selectedMcqIndex === idx;
            const isCorrect = disabled && idx === question.correctIndex;
            const isWrongSelected = disabled && selected && idx !== question.correctIndex;
            return (
              <button
                key={idx}
                disabled={disabled}
                onClick={() => onChange({ ...answerState, selectedMcqIndex: idx })}
                className={`min-h-[82px] p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 relative ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-500/10 shadow-[0_6px_18px_-8px_rgba(13,148,136,0.45)]'
                    : isWrongSelected
                      ? 'border-amber-500 bg-amber-500/10'
                      : selected
                        ? 'border-[#5B3CF5] bg-[#5B3CF5]/10 shadow-[0_4px_14px_-6px_rgba(91,60,245,0.35)]'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:border-[#5B3CF5]/55'
                }`}
              >
                <span className="absolute top-1.5 left-2 text-[11px] font-bold text-[var(--kq-muted)]">
                  {String.fromCharCode(65 + idx)}
                </span>
                <MatrixCellSvg cell={cell} size={50} />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.type === 'ROTATION_CHOICE' && payload?.kind === 'PolyominoRotation') {
    return (
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] max-w-[236px] mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--kq-muted)]">
              Original → Turn {payload.rotatedDegree}° CW
            </span>
            {disabled && (
              <button
                onClick={() => setPreviewRotated((v) => !v)}
                className="px-2 py-0.5 rounded-lg bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300 text-[11px] font-bold flex items-center gap-1"
              >
                <RotateCw className="w-3 h-3" /> {previewRotated ? '0°' : `${payload.rotatedDegree}°`}
              </button>
            )}
          </div>
          <div className="p-2 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)]">
            <div
              style={{
                transform: disabled && previewRotated ? `rotate(${payload.rotatedDegree}deg)` : 'rotate(0deg)',
                transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <PolyominoSvg cells={payload.targetShape} size={72} highlightColor="#6D3DF5" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {payload.optionShapes.map((shape, idx) => {
            const selected = answerState.selectedMcqIndex === idx;
            const isCorrect = disabled && idx === question.correctIndex;
            const isWrongSelected = disabled && selected && idx !== question.correctIndex;
            return (
              <button
                key={idx}
                disabled={disabled}
                onClick={() => onChange({ ...answerState, selectedMcqIndex: idx })}
                className={`min-h-[88px] p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : isWrongSelected
                      ? 'border-amber-500 bg-amber-500/10'
                      : selected
                        ? 'border-[#6D3DF5] bg-[#6D3DF5]/10'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#6D3DF5]/60'
                }`}
              >
                <PolyominoSvg cells={shape} size={58} highlightColor="#8B5CF6" />
                <span className="text-[11px] font-bold text-[var(--kq-muted)]">{question.options[idx]}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.type === 'MEMORY_GRID' && payload?.kind === 'MemoryGrid') {
    const totalCells = payload.gridSize * payload.gridSize;
    const canPeek = memoryPeeksRemaining === undefined || memoryPeeksRemaining > 0;
    return (
      <div className="space-y-3.5 flex flex-col items-center">
        <div className="w-full max-w-[260px] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--kq-muted)] tabular-nums">
              {memoryFlashVisible
                ? 'Memorize the glowing tiles...'
                : `Selected ${answerState.selectedGridIndices.length} / ${payload.highlightedCells.length}`}
            </span>
            {!memoryFlashVisible && !disabled && (
              <button
                disabled={!canPeek}
                onClick={onReplayMemoryFlash}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--kq-surface-tint)] text-[#6D3DF5] dark:text-[#B79CFF] disabled:opacity-45 flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                {memoryPeeksRemaining !== undefined
                  ? canPeek
                    ? `Peek (${memoryPeeksRemaining})`
                    : 'No peeks left'
                  : 'Peek again'}
              </button>
            )}
          </div>
          {memoryFlashVisible && (
            <div className="h-1.5 w-full rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
              <div
                className="h-full bg-[#6D3DF5] dark:bg-violet-400 rounded-full transition-[width] duration-75"
                style={{ width: `${Math.max(0, Math.min(100, memoryFlashProgress))}%` }}
              />
            </div>
          )}
        </div>
        <div
          className="kq-tile-tray grid gap-2 p-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]"
          style={{ gridTemplateColumns: `repeat(${payload.gridSize}, minmax(0, 64px))`, width: '100%', maxWidth: payload.gridSize * 64 + (payload.gridSize - 1) * 8 + 20 }}
        >
          {Array.from({ length: totalCells }, (_, idx) => {
            const isHighlighted = payload.highlightedCells.includes(idx);
            const isSelected = answerState.selectedGridIndices.includes(idx);
            const showLit = memoryFlashVisible ? isHighlighted : isSelected;
            const isCorrectHit = disabled && isHighlighted && isSelected;
            const isWrongTap = disabled && !isHighlighted && isSelected;
            const isMissed = disabled && isHighlighted && !isSelected;

            return (
              <button
                key={idx}
                disabled={disabled || memoryFlashVisible}
                onClick={() => {
                  const exists = answerState.selectedGridIndices.includes(idx);
                  const next = exists
                    ? answerState.selectedGridIndices.filter((x) => x !== idx)
                    : [...answerState.selectedGridIndices, idx];
                  onChange({ ...answerState, selectedGridIndices: next });
                }}
                className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-all ${
                  isCorrectHit
                    ? 'bg-emerald-500 border-emerald-300 text-white'
                    : isWrongTap
                      ? 'bg-rose-500/20 border-rose-500 text-rose-500'
                      : isMissed
                        ? 'bg-amber-400/35 border-amber-500 text-amber-700 dark:text-amber-300'
                        : showLit
                          ? 'kq-lit-tile bg-[#6D3DF5] border-violet-400 scale-[0.98]'
                          : 'bg-[var(--kq-surface)] border-[var(--kq-border)] hover:border-[#6D3DF5]/50'
                }`}
                aria-label={`Grid cell ${idx + 1}`}
                aria-pressed={isSelected}
              >
                {isCorrectHit && <Check className="w-5 h-5" />}
                {isWrongTap && <X className="w-5 h-5" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.type === 'ORDER_SEQUENCE' && payload?.kind === 'Sequence') {
    const remaining = payload.itemsToOrder.filter((item) => !answerState.selectedOrderList.includes(item));
    return (
      <div className="space-y-3.5">
        <div className="min-h-[54px] p-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] flex flex-wrap items-center justify-center gap-2">
          {answerState.selectedOrderList.length === 0 ? (
            <span className="text-xs sm:text-sm text-[var(--kq-muted)]">
              Tap items below in order (or type digits on keyboard)...
            </span>
          ) : (
            answerState.selectedOrderList.map((val, idx) => (
              <button
                key={`${val}_${idx}`}
                disabled={disabled}
                onClick={() => {
                  const next = answerState.selectedOrderList.filter((_, i) => i !== idx);
                  onChange({ ...answerState, selectedOrderList: next });
                }}
                title="Tap to remove"
                className="px-3 py-1.5 rounded-xl bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b font-bold text-sm sm:text-base tabular-nums flex items-center gap-1 disabled:hover:bg-[#6D3DF5]"
              >
                <span>{val}</span>
                {!disabled && <X className="w-3 h-3 opacity-75" />}
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {remaining.map((val) => (
            <button
              key={val}
              disabled={disabled}
              onClick={() =>
                onChange({ ...answerState, selectedOrderList: [...answerState.selectedOrderList, val] })
              }
              className="min-h-[46px] min-w-[52px] px-3.5 py-2 rounded-xl bg-[var(--kq-surface)] border-2 border-[var(--kq-border)] hover:border-[#6D3DF5] text-base font-bold text-[var(--kq-text)] tabular-nums"
            >
              {val}
            </button>
          ))}
          {!disabled && answerState.selectedOrderList.length > 0 && (
            <button
              onClick={() => onChange({ ...answerState, selectedOrderList: [] })}
              className="min-h-[46px] px-3 py-2 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1 hover:bg-[var(--kq-surface-tint)]"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>
    );
  }

  if (question.type === 'SYMBOL_SEARCH' && payload?.kind === 'SymbolSearch') {
    return (
      <div className="space-y-3 flex flex-col items-center">
        <p className="text-xs font-bold text-[var(--kq-muted)] tabular-nums">
          Selected {answerState.selectedGridIndices.length} of {payload.targetIndices.length} matching{' '}
          <span className="text-sm text-[#6D3DF5] dark:text-violet-300">{payload.targetSymbol}</span>
        </p>
        <div className="grid grid-cols-4 gap-2 max-w-[288px] w-full">
          {payload.gridSymbols.map((sym, idx) => {
            const selected = answerState.selectedGridIndices.includes(idx);
            const isTarget = payload.targetIndices.includes(idx);
            const isHit = disabled && isTarget && selected;
            const isMissed = disabled && isTarget && !selected;
            const isDecoyTap = disabled && !isTarget && selected;
            return (
              <button
                key={idx}
                disabled={disabled}
                onClick={() => {
                  const exists = answerState.selectedGridIndices.includes(idx);
                  const next = exists
                    ? answerState.selectedGridIndices.filter((x) => x !== idx)
                    : [...answerState.selectedGridIndices, idx];
                  onChange({ ...answerState, selectedGridIndices: next });
                }}
                className={`min-h-[52px] rounded-xl border-2 text-xl flex items-center justify-center transition-all ${
                  isHit
                    ? 'border-emerald-500 bg-emerald-500/18 text-emerald-700 dark:text-emerald-300'
                    : isMissed
                      ? 'border-amber-500 bg-amber-400/20 text-amber-700 dark:text-amber-300'
                      : isDecoyTap
                        ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                        : selected
                          ? 'border-[#6D3DF5] bg-[#6D3DF5]/15 text-[#6D3DF5] dark:text-violet-300'
                          : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/50'
                }`}
              >
                {sym}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.type === 'PAIRS_MATCH' && payload?.kind === 'Pairs') {
    const linkedLeftByRight: Record<number, number> = {};
    for (const [lKey, rVal] of Object.entries(answerState.selectedPairs)) {
      linkedLeftByRight[rVal] = Number(lKey);
    }

    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold text-[var(--kq-muted)] text-center">
          Tap a word on the left, then its matching partner on the right (tap a matched left item to unlink).
        </p>
        <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
          <div className="space-y-2">
            {payload.leftItems.map((word, lIdx) => {
              const matchedRightIdx = answerState.selectedPairs[lIdx];
              const isActive = activeLeftPair === lIdx;
              const badgeColor = PAIR_BADGE_COLORS[lIdx % PAIR_BADGE_COLORS.length];
              return (
                <button
                  key={word}
                  disabled={disabled}
                  onClick={() => {
                    if (matchedRightIdx !== undefined && activeLeftPair !== lIdx) {
                      const nextPairs = { ...answerState.selectedPairs };
                      delete nextPairs[lIdx];
                      onChange({ ...answerState, selectedPairs: nextPairs });
                      setActiveLeftPair(lIdx);
                    } else {
                      setActiveLeftPair(lIdx);
                    }
                  }}
                  className={`w-full min-h-[46px] px-3 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold text-left flex items-center justify-between gap-1.5 transition-all ${
                    isActive
                      ? 'border-[#6D3DF5] bg-[#6D3DF5] text-white'
                      : matchedRightIdx !== undefined
                        ? 'border-emerald-500/70 bg-emerald-500/10 text-[var(--kq-text)]'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)]'
                  }`}
                >
                  <span className="truncate">{word}</span>
                  {matchedRightIdx !== undefined && (
                    <span className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 ${badgeColor}`}>
                      {lIdx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="space-y-2">
            {payload.rightItems.map((word, rIdx) => {
              const linkedLeft = linkedLeftByRight[rIdx];
              const isLinked = linkedLeft !== undefined;
              const badgeColor = isLinked
                ? PAIR_BADGE_COLORS[linkedLeft % PAIR_BADGE_COLORS.length]
                : '';
              return (
                <button
                  key={word}
                  disabled={disabled || activeLeftPair === null}
                  onClick={() => {
                    if (activeLeftPair === null) return;
                    const nextPairs = { ...answerState.selectedPairs };
                    // Ensure 1-to-1 bijection by clearing any previous left item pointing to rIdx
                    for (const [k, v] of Object.entries(nextPairs)) {
                      if (v === rIdx) delete nextPairs[Number(k)];
                    }
                    nextPairs[activeLeftPair] = rIdx;
                    onChange({ ...answerState, selectedPairs: nextPairs });
                    setActiveLeftPair(null);
                  }}
                  className={`w-full min-h-[46px] px-3 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-between gap-1.5 transition-all ${
                    isLinked
                      ? 'border-[#6D3DF5]/60 bg-[#6D3DF5]/10 text-[var(--kq-text)]'
                      : activeLeftPair !== null
                        ? 'border-[#6D3DF5] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:bg-[#6D3DF5]/10'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-muted)]'
                  }`}
                >
                  <span className="truncate">{word}</span>
                  {isLinked && (
                    <span className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 ${badgeColor}`}>
                      {linkedLeft + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {question.options.map((opt, idx) => {
        const selected = answerState.selectedMcqIndex === idx;
        const isCorrect = disabled && idx === question.correctIndex;
        const isWrongSelected = disabled && selected && idx !== question.correctIndex;
        const isFifth = question.options.length === 5 && idx === 4;
        const letter = String.fromCharCode(65 + idx);
        return (
          <div
            key={idx}
            className={`min-h-[54px] rounded-2xl border-2 transition-all flex items-stretch overflow-hidden ${
              isFifth ? 'sm:col-span-2' : ''
            } ${
              isCorrect
                ? 'border-emerald-500 bg-emerald-500/10 text-[var(--kq-text)]'
                : isWrongSelected
                  ? 'border-amber-500 bg-amber-500/10 text-[var(--kq-text)]'
                  : selected
                    ? 'border-[#6D3DF5] bg-[#6D3DF5]/10 text-[var(--kq-text)] shadow-sm'
                    : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60'
            }`}
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...answerState, selectedMcqIndex: idx })}
              className="flex-1 min-w-0 px-3 py-2.5 text-left font-semibold text-sm sm:text-[0.95rem] flex items-center gap-2.5 cursor-pointer disabled:cursor-default"
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                  isCorrect
                    ? 'bg-emerald-600 text-white'
                    : isWrongSelected
                      ? 'bg-amber-500 text-[#111318]'
                      : selected
                        ? 'bg-[#6D3DF5] text-white'
                        : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
                }`}
              >
                {isCorrect ? (
                  <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                ) : isWrongSelected ? (
                  <X className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                ) : (
                  letter
                )}
              </span>
              <span className="leading-snug flex-1 min-w-0">{opt}</span>
            </button>
            <button
              type="button"
              onClick={() => speakText(`${letter}. ${opt}`, language)}
              aria-label={`Hear option ${letter}: ${opt}`}
              title={`Hear option ${letter}`}
              className="w-11 shrink-0 flex items-center justify-center border-l border-[var(--kq-border)]/70 text-[var(--kq-muted)] hover:text-[var(--kq-accent-ink)] hover:bg-[var(--kq-accent-soft)] transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
