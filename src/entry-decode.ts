// Entry for the Decode page: loads the shared styles, shows a random lab table, then wires the page.
import './styles/index.css';
import { mountDecodePage } from './pages/decode';
import { mountLabTable } from './ui/lab-table';

mountLabTable(document);
mountDecodePage(document);
