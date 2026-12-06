import { createTheme, Modal, type MantineColorsTuple } from '@mantine/core';

export type ThemeName = 'excel' | 'pink';

// Office green; shade 7 is the Excel brand colour.
const excelGreen: MantineColorsTuple = [
  '#e9f5ee', '#d3eadd', '#a7d4ba', '#78bd95', '#52aa77',
  '#389e64', '#21935a', '#107c41', '#0e6c39', '#0a5c30',
];

const rose: MantineColorsTuple = [
  '#fff0f5', '#fcdfe9', '#f6bdd2', '#f098b9', '#ea79a4',
  '#e66596', '#d9548a', '#b83d70', '#a43463', '#902954',
];

const modalMotion = Modal.extend({
  defaultProps: { transitionProps: { transition: 'pop', duration: 180 } },
});

export const themes = {
  excel: createTheme({
    primaryColor: 'excel',
    primaryShade: 7,
    colors: { excel: excelGreen },
    black: '#212121',
    fontFamily: "Aptos, Calibri, Carlito, 'Segoe UI', sans-serif",
    headings: { fontFamily: "Aptos, Calibri, Carlito, 'Segoe UI', sans-serif" },
    defaultRadius: 2,
    components: { Modal: modalMotion },
  }),
  pink: createTheme({
    primaryColor: 'rose',
    primaryShade: 7,
    colors: { rose },
    black: '#4a2b3a',
    fontFamily: "Nunito, 'Segoe UI', sans-serif",
    headings: { fontFamily: "Nunito, 'Segoe UI', sans-serif" },
    defaultRadius: 'lg',
    components: { Modal: modalMotion },
  }),
};
