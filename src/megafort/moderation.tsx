import axios from 'axios';
import { mountCabinet } from './cabinet/Cabinet';

// Only the HttpOnly cookie scoped to /api/cabinet. Never read or refresh bot tokens.
const api = axios.create({ baseURL: '/api', timeout: 12000, withXSRFToken: false });
mountCabinet(api, 'cabinet');
