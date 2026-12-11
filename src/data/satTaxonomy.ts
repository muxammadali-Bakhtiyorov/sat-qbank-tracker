import type { SectionDefinition, SectionId } from '../types/sat';

export const SUBTYPE_HOTKEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U'] as const;

export const SAT_SECTIONS: Record<SectionId, SectionDefinition> = {
  rw: {
    id: 'rw',
    label: 'Reading & Writing',
    shortLabel: 'R&W',
    choices: ['A', 'B', 'C', 'D'],
    groups: [
      {
        id: 'rw-craft',
        name: 'Craft and Structure',
        key: '1',
        subtypes: [
          'Words in Context',
          'Text Structure and Purpose',
          'Cross-Text Connections',
        ],
      },
      {
        id: 'rw-info',
        name: 'Information and Ideas',
        key: '2',
        subtypes: [
          'Central Ideas and Details',
          'Command of Evidence (Textual)',
          'Command of Evidence (Quantitative)',
          'Inferences',
        ],
      },
      {
        id: 'rw-conventions',
        name: 'Standard English Conventions',
        key: '3',
        subtypes: [
          'Boundaries',
          'Form, Structure, and Sense',
        ],
      },
      {
        id: 'rw-expression',
        name: 'Expression of Ideas',
        key: '4',
        subtypes: [
          'Rhetorical Synthesis',
          'Transitions',
        ],
      },
    ],
  },
  math: {
    id: 'math',
    label: 'Math',
    shortLabel: 'Math',
    choices: ['A', 'B', 'C', 'D', 'SPR'],
    groups: [
      {
        id: 'math-algebra',
        name: 'Algebra',
        key: '1',
        subtypes: [
          'Linear equations in one variable',
          'Linear functions',
          'Linear equations in two variables',
          'Systems of two linear equations in two variables',
          'Linear inequalities in one or two variables',
        ],
      },
      {
        id: 'math-advanced',
        name: 'Advanced Math',
        key: '2',
        subtypes: [
          'Nonlinear functions',
          'Nonlinear equations in one variable and systems of equations in two variables',
          'Equivalent expressions',
        ],
      },
      {
        id: 'math-psda',
        name: 'Problem-Solving and Data Analysis',
        key: '3',
        subtypes: [
          'Ratios, rates, proportional relationships, and units',
          'Percentages',
          'One-variable data: Distributions and measures of center and spread',
          'Two-variable data: Models and scatterplots',
          'Probability and conditional probability',
          'Inference from sample statistics and margin of error',
          'Evaluating statistical claims: Observational studies and experiments',
        ],
      },
      {
        id: 'math-geom',
        name: 'Geometry and Trigonometry',
        key: '4',
        subtypes: [
          'Area and volume',
          'Lines, angles, and triangles',
          'Right triangles and trigonometry',
          'Circles',
        ],
      },
    ],
  },
};
