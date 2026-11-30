// Entry for the Encode page: loads the shared styles, shows a random lab table, then wires the page.
import './styles/index.css';
import { mountEncodePage } from './pages/encode';
import { mountLabTable } from './ui/lab-table';

mountLabTable(document);
mountEncodePage(document);
