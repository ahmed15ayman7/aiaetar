/* @ds-bundle: {"format":4,"namespace":"Aiaetar","components":[{"name":"Button"},{"name":"StatusBadge"},{"name":"RoleBadge"},{"name":"Field"},{"name":"StatCard"},{"name":"DataTable"},{"name":"IssueStepper"},{"name":"VerifyResult"},{"name":"CertificateTemplate"},{"name":"Sidebar"},{"name":"ConfirmDialog"},{"name":"RecordTimeline"},{"name":"NotificationList"},{"name":"QRCode"},{"name":"Select"},{"name":"DatePicker"},{"name":"Icon"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;
  var useState = React.useState, useMemo = React.useMemo, useEffect = React.useEffect;

  // Lucide icons (ISC), the icon set the AIAETAR codebase uses via lucide-react.
  var ICONS = {"users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <path d=\"M16 3.13a4 4 0 0 1 0 7.75\" />","building-2":"<path d=\"M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z\" /> <path d=\"M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2\" /> <path d=\"M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2\" /> <path d=\"M10 6h4\" /> <path d=\"M10 10h4\" /> <path d=\"M10 14h4\" /> <path d=\"M10 18h4\" />","book-open":"<path d=\"M12 7v14\" /> <path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\" />","presentation":"<path d=\"M2 3h20\" /> <path d=\"M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3\" /> <path d=\"m7 21 5-5 5 5\" />","calendar-check":"<path d=\"M8 2v4\" /> <path d=\"M16 2v4\" /> <rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\" /> <path d=\"M3 10h18\" /> <path d=\"m9 16 2 2 4-4\" />","clipboard-check":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /> <path d=\"m9 14 2 2 4-4\" />","award":"<path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\" /> <circle cx=\"12\" cy=\"8\" r=\"6\" />","handshake":"<path d=\"m11 17 2 2a1 1 0 1 0 3-3\" /> <path d=\"m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4\" /> <path d=\"m21 3 1 11h-2\" /> <path d=\"M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3\" /> <path d=\"M3 4h8\" />","shield-check":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /> <path d=\"m9 12 2 2 4-4\" />","chart-column":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"M18 17V9\" /> <path d=\"M13 17V5\" /> <path d=\"M8 17v-3\" />","user-cog":"<circle cx=\"18\" cy=\"15\" r=\"3\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> <path d=\"M10 15H6a4 4 0 0 0-4 4v2\" /> <path d=\"m21.7 16.4-.9-.3\" /> <path d=\"m15.2 13.9-.9-.3\" /> <path d=\"m16.6 18.7.3-.9\" /> <path d=\"m19.1 12.2.3-.9\" /> <path d=\"m19.6 18.7-.4-1\" /> <path d=\"m16.8 12.3-.4-1\" /> <path d=\"m14.3 16.6 1-.4\" /> <path d=\"m20.7 13.8 1-.4\" />","layout-dashboard":"<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />","search":"<circle cx=\"11\" cy=\"11\" r=\"8\" /> <path d=\"m21 21-4.3-4.3\" />","download":"<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /> <polyline points=\"7 10 12 15 17 10\" /> <line x1=\"12\" x2=\"12\" y1=\"15\" y2=\"3\" />","plus":"<path d=\"M5 12h14\" /> <path d=\"M12 5v14\" />","qr-code":"<rect width=\"5\" height=\"5\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"5\" height=\"5\" x=\"16\" y=\"3\" rx=\"1\" /> <rect width=\"5\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" /> <path d=\"M21 16h-3a2 2 0 0 0-2 2v3\" /> <path d=\"M21 21v.01\" /> <path d=\"M12 7v3a2 2 0 0 1-2 2H7\" /> <path d=\"M3 12h.01\" /> <path d=\"M12 3h.01\" /> <path d=\"M12 16v.01\" /> <path d=\"M16 12h1\" /> <path d=\"M21 12v.01\" /> <path d=\"M12 21v-1\" />","bell":"<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\" /> <path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\" />","history":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /> <path d=\"M3 3v5h5\" /> <path d=\"M12 7v5l4 2\" />","ban":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m4.9 4.9 14.2 14.2\" />","refresh-cw":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /> <path d=\"M21 3v5h-5\" /> <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /> <path d=\"M8 16H3v5\" />","check":"<path d=\"M20 6 9 17l-5-5\" />","file-text":"<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\" /> <path d=\"M14 2v4a2 2 0 0 0 2 2h4\" /> <path d=\"M10 9H8\" /> <path d=\"M16 13H8\" /> <path d=\"M16 17H8\" />","upload":"<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /> <polyline points=\"17 8 12 3 7 8\" /> <line x1=\"12\" x2=\"12\" y1=\"3\" y2=\"15\" />","triangle-alert":"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /> <path d=\"M12 9v4\" /> <path d=\"M12 17h.01\" />","circle-check":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m9 12 2 2 4-4\" />","x":"<path d=\"M18 6 6 18\" /> <path d=\"m6 6 12 12\" />","chevron-left":"<path d=\"m15 18-6-6 6-6\" />","chevron-right":"<path d=\"m9 18 6-6-6-6\" />","log-out":"<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" /> <polyline points=\"16 17 21 12 16 7\" /> <line x1=\"21\" x2=\"9\" y1=\"12\" y2=\"12\" />","eye":"<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />","sun":"<circle cx=\"12\" cy=\"12\" r=\"4\" /> <path d=\"M12 2v2\" /> <path d=\"M12 20v2\" /> <path d=\"m4.93 4.93 1.41 1.41\" /> <path d=\"m17.66 17.66 1.41 1.41\" /> <path d=\"M2 12h2\" /> <path d=\"M20 12h2\" /> <path d=\"m6.34 17.66-1.41 1.41\" /> <path d=\"m19.07 4.93-1.41 1.41\" />","moon":"<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\" />","languages":"<path d=\"m5 8 6 6\" /> <path d=\"m4 14 6-6 2-3\" /> <path d=\"M2 5h12\" /> <path d=\"M7 2h1\" /> <path d=\"m22 22-5-10-5 10\" /> <path d=\"M14 18h6\" />","user":"<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" /> <circle cx=\"12\" cy=\"7\" r=\"4\" />","chevron-down":"<path d=\"m6 9 6 6 6-6\" />","menu":"<line x1=\"4\" x2=\"20\" y1=\"12\" y2=\"12\" /> <line x1=\"4\" x2=\"20\" y1=\"6\" y2=\"6\" /> <line x1=\"4\" x2=\"20\" y1=\"18\" y2=\"18\" />","settings":"<path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />","sliders-horizontal":"<line x1=\"21\" x2=\"14\" y1=\"4\" y2=\"4\" /> <line x1=\"10\" x2=\"3\" y1=\"4\" y2=\"4\" /> <line x1=\"21\" x2=\"12\" y1=\"12\" y2=\"12\" /> <line x1=\"8\" x2=\"3\" y1=\"12\" y2=\"12\" /> <line x1=\"21\" x2=\"16\" y1=\"20\" y2=\"20\" /> <line x1=\"12\" x2=\"3\" y1=\"20\" y2=\"20\" /> <line x1=\"14\" x2=\"14\" y1=\"2\" y2=\"6\" /> <line x1=\"8\" x2=\"8\" y1=\"10\" y2=\"14\" /> <line x1=\"16\" x2=\"16\" y1=\"18\" y2=\"22\" />","monitor":"<rect width=\"20\" height=\"14\" x=\"2\" y=\"3\" rx=\"2\" /> <line x1=\"8\" x2=\"16\" y1=\"21\" y2=\"21\" /> <line x1=\"12\" x2=\"12\" y1=\"17\" y2=\"21\" />","log-in":"<path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\" /> <polyline points=\"10 17 15 12 10 7\" /> <line x1=\"15\" x2=\"3\" y1=\"12\" y2=\"12\" />","ellipsis-vertical":"<circle cx=\"12\" cy=\"12\" r=\"1\" /> <circle cx=\"12\" cy=\"5\" r=\"1\" /> <circle cx=\"12\" cy=\"19\" r=\"1\" />","columns-3":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M9 3v18\" /> <path d=\"M15 3v18\" />","list-filter":"<path d=\"M3 6h18\" /> <path d=\"M7 12h10\" /> <path d=\"M10 18h4\" />","rows-3":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M21 9H3\" /> <path d=\"M21 15H3\" />","chevron-up":"<path d=\"m18 15-6-6-6 6\" />","copy":"<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" /> <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />","link":"<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\" /> <path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\" />","archive":"<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\" /> <path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\" /> <path d=\"M10 12h4\" />","pencil":"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /> <path d=\"m15 5 4 4\" />","calendar":"<path d=\"M8 2v4\" /> <path d=\"M16 2v4\" /> <rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\" /> <path d=\"M3 10h18\" />","circle-play":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <polygon points=\"10 8 16 12 10 16 10 8\" />","video":"<path d=\"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5\" /> <rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\" />","briefcase":"<path d=\"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16\" /> <rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\" />","clock":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <polyline points=\"12 6 12 12 16 14\" />","layers":"<path d=\"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z\" /> <path d=\"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65\" /> <path d=\"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65\" />","monitor-play":"<path d=\"M10 7.75a.75.75 0 0 1 1.142-.638l3.664 2.249a.75.75 0 0 1 0 1.278l-3.664 2.25a.75.75 0 0 1-1.142-.64z\" /> <path d=\"M12 17v4\" /> <path d=\"M8 21h8\" /> <rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2\" />","sparkles":"<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\" /> <path d=\"M20 3v4\" /> <path d=\"M22 5h-4\" /> <path d=\"M4 17v2\" /> <path d=\"M5 18H3\" />","image-plus":"<path d=\"M16 5h6\" /> <path d=\"M19 2v6\" /> <path d=\"M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5\" /> <path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\" /> <circle cx=\"9\" cy=\"9\" r=\"2\" />","trash-2":"<path d=\"M3 6h18\" /> <path d=\"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6\" /> <path d=\"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2\" /> <line x1=\"10\" x2=\"10\" y1=\"11\" y2=\"17\" /> <line x1=\"14\" x2=\"14\" y1=\"11\" y2=\"17\" />","arrow-up":"<path d=\"m5 12 7-7 7 7\" /> <path d=\"M12 19V5\" />","arrow-down":"<path d=\"M12 5v14\" /> <path d=\"m19 12-7 7-7-7\" />","user-check":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> <polyline points=\"16 11 18 13 22 9\" />","phone":"<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z\" />","mail":"<rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\" /> <path d=\"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7\" />","stamp":"<path d=\"M5 22h14\" /> <path d=\"M19.27 13.73A2.5 2.5 0 0 0 17.5 13h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1.5c0-.66-.26-1.3-.73-1.77Z\" /> <path d=\"M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-3-3c-1.66 0-3 1-3 3s1 2 1 3.5V13\" />","badge-check":"<path d=\"M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z\" /> <path d=\"m9 12 2 2 4-4\" />","newspaper":"<path d=\"M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2\" /> <path d=\"M18 14h-8\" /> <path d=\"M15 18h-5\" /> <path d=\"M10 6h8v4h-8V6Z\" />","file-pen":"<path d=\"M12.5 22H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v9.5\" /> <path d=\"M14 2v4a2 2 0 0 0 2 2h4\" /> <path d=\"M13.378 15.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z\" />","inbox":"<polyline points=\"22 12 16 12 14 15 10 15 8 12 2 12\" /> <path d=\"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\" />","circle-pause":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <line x1=\"10\" x2=\"10\" y1=\"15\" y2=\"9\" /> <line x1=\"14\" x2=\"14\" y1=\"15\" y2=\"9\" />","hourglass":"<path d=\"M5 22h14\" /> <path d=\"M5 2h14\" /> <path d=\"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22\" /> <path d=\"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2\" />","printer":"<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\" /> <path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\" /> <rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\" />","maximize":"<path d=\"M8 3H5a2 2 0 0 0-2 2v3\" /> <path d=\"M21 8V5a2 2 0 0 0-2-2h-3\" /> <path d=\"M3 16v3a2 2 0 0 0 2 2h3\" /> <path d=\"M16 21h3a2 2 0 0 0 2-2v-3\" />","minimize":"<path d=\"M8 3v3a2 2 0 0 1-2 2H3\" /> <path d=\"M21 8h-3a2 2 0 0 1-2-2V3\" /> <path d=\"M3 16h3a2 2 0 0 1 2 2v3\" /> <path d=\"M16 21v-3a2 2 0 0 1 2-2h3\" />","zoom-in":"<circle cx=\"11\" cy=\"11\" r=\"8\" /> <line x1=\"21\" x2=\"16.65\" y1=\"21\" y2=\"16.65\" /> <line x1=\"11\" x2=\"11\" y1=\"8\" y2=\"14\" /> <line x1=\"8\" x2=\"14\" y1=\"11\" y2=\"11\" />","zoom-out":"<circle cx=\"11\" cy=\"11\" r=\"8\" /> <line x1=\"21\" x2=\"16.65\" y1=\"21\" y2=\"16.65\" /> <line x1=\"8\" x2=\"14\" y1=\"11\" y2=\"11\" />","linkedin":"<path d=\"M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z\" /> <rect width=\"4\" height=\"12\" x=\"2\" y=\"9\" /> <circle cx=\"4\" cy=\"4\" r=\"2\" />","share-2":"<circle cx=\"18\" cy=\"5\" r=\"3\" /> <circle cx=\"6\" cy=\"12\" r=\"3\" /> <circle cx=\"18\" cy=\"19\" r=\"3\" /> <line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\" /> <line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\" />","send":"<path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\" /> <path d=\"m21.854 2.147-10.94 10.939\" />","flag":"<path d=\"M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z\" /> <line x1=\"4\" x2=\"4\" y1=\"22\" y2=\"15\" />","receipt":"<path d=\"M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z\" /> <path d=\"M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8\" /> <path d=\"M12 17.5v-11\" />","wallet":"<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\" /> <path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\" />","banknote":"<rect width=\"20\" height=\"12\" x=\"2\" y=\"6\" rx=\"2\" /> <circle cx=\"12\" cy=\"12\" r=\"2\" /> <path d=\"M6 12h.01M18 12h.01\" />","globe":"<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" /> <path d=\"M2 12h20\" />","layout-grid":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\" /> <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" />","book-open-text":"<path d=\"M12 7v14\" /> <path d=\"M16 12h2\" /> <path d=\"M16 8h2\" /> <path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\" /> <path d=\"M6 12h2\" /> <path d=\"M6 8h2\" />","panel-left":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M9 3v18\" />"};

  var LANG = 'ar';
  function lang(p) { return (p && p.lang) || LANG; }
  function L(p, ar, en) { return lang(p) === 'en' ? en : ar; }
  function setLang(l) { LANG = l === 'en' ? 'en' : 'ar'; }

  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }

  function Icon(p) {
    var body = ICONS[p.name] || '';
    return h('svg', { className: cx('ai-icon', p.flip && 'ai-flip', p.className), viewBox: '0 0 24 24', 'aria-hidden': p.label ? undefined : 'true', role: p.label ? 'img' : undefined, 'aria-label': p.label, dangerouslySetInnerHTML: { __html: body } });
  }

  function Button(p) {
    var variant = p.variant || 'primary', size = p.size || 'md';
    var rest = Object.assign({}, p); delete rest.variant; delete rest.size; delete rest.icon; delete rest.className; delete rest.children;
    return h('button', Object.assign({ type: 'button' }, rest, { className: cx('ai-btn', 'ai-btn-' + variant, size !== 'md' && 'ai-btn-' + size, p.className) }),
      p.icon ? h(Icon, { name: p.icon }) : null, p.children);
  }

  var STATUS = {
    valid: { ar: 'سارية', en: 'Valid' },
    superseded: { ar: 'مستبدلة', en: 'Superseded' },
    revoked: { ar: 'ملغاة', en: 'Revoked' },
    pending: { ar: 'بانتظار الاعتماد', en: 'Pending approval' },
    suspended: { ar: 'معلّقة', en: 'Suspended' },
    expired: { ar: 'منتهية', en: 'Expired' },
    draft: { ar: 'مسودة', en: 'Draft' }
  };
  function StatusBadge(p) {
    var s = STATUS[p.status] ? p.status : 'draft';
    return h('span', { className: cx('ai-badge', 'ai-badge-' + s) }, p.children || STATUS[s][lang(p)]);
  }

  var ROLES = {
    ceo: { ar: 'المدير التنفيذي', en: 'Chief Executive', code: 'CE', approver: true },
    education: { ar: 'مدير قطاع التعليم والتأهيل', en: 'Education & Qualification Director', code: 'ED' },
    quality: { ar: 'مدير مراقبة وتوكيد الجودة', en: 'Quality Assurance Director', code: 'QA' },
    certificates: { ar: 'مسؤول الشهادات', en: 'Certificates Officer', code: 'CO' },
    trainer: { ar: 'المدرب', en: 'Trainer', code: 'TR' },
    trainee: { ar: 'المتدرب', en: 'Trainee', code: 'TE' },
    it: { ar: 'مدير النظام', en: 'System Administrator', code: 'IT' },
    editor_chief: { ar: 'رئيس التحرير', en: 'Editor-in-Chief', code: 'EC' },
    editor: { ar: 'المحرر', en: 'Editor', code: 'EE' },
    facility: { ar: 'مسؤول المنشأة', en: 'Facility Officer', code: 'FO' }
  };
  function RoleBadge(p) {
    var r = ROLES[p.role] || ROLES.trainee;
    return h('span', { className: cx('ai-role', r.approver && 'ai-role-approver') },
      h('span', { className: 'ai-role-mark', 'aria-hidden': 'true' }, r.code), r[lang(p)]);
  }

  // Branded select: a combobox button + listbox popup in the institute's identity (navy, gold check, gold accent bar).
  // onChange receives an event-like object, so code written for a native <select> keeps working: e.target.value.
  var selSeq = 0;
  function portal(node) { var RD = window.ReactDOM; return RD && RD.createPortal && typeof document !== 'undefined' ? RD.createPortal(node, document.body) : node; }
  function Select(p) {
    var autoId = useMemo(function () { return 'ai-sel-' + (++selSeq); }, []);
    var id = p.id || autoId, listId = id + '-list';
    var opts = (p.options || []).map(function (o) { return typeof o === 'object' ? o : { value: String(o), label: String(o) }; });
    var controlled = p.value !== undefined;
    var iv = useState(p.defaultValue !== undefined ? p.defaultValue : (opts[0] ? opts[0].value : '')), inner = iv[0], setInner = iv[1];
    var value = controlled ? p.value : inner;
    var ov = useState(false), open = ov[0], setOpen = ov[1];
    var av = useState(-1), act = av[0], setAct = av[1];
    var uv = useState(false), up = uv[0], setUp = uv[1];
    var qv = useState(''), q = qv[0], setQ = qv[1];
    var wrap = React.useRef(null), btn = React.useRef(null), list = React.useRef(null), pop = React.useRef(null), typed = React.useRef({ s: '', t: 0 });
    var pv = useState(null), pos = pv[0], setPos = pv[1];
    var searchable = p.searchable != null ? p.searchable : opts.length > 8;
    var shown = q ? opts.filter(function (o) { return String(o.label).toLowerCase().indexOf(q.toLowerCase()) !== -1 || String(o.value).toLowerCase().indexOf(q.toLowerCase()) !== -1; }) : opts;
    var curIdx = -1; opts.forEach(function (o, i) { if (String(o.value) === String(value)) curIdx = i; });
    var cur = curIdx >= 0 ? opts[curIdx] : null;
    useEffect(function () {
      if (!open) return;
      function out(e) { if (wrap.current && !wrap.current.contains(e.target) && !(pop.current && pop.current.contains(e.target))) close(false); }
      function place() { setPos(measure()); }
      document.addEventListener('pointerdown', out);
      window.addEventListener('scroll', place, true); window.addEventListener('resize', place);
      return function () { document.removeEventListener('pointerdown', out); window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
    }, [open]);
    useEffect(function () {
      if (!open || !list.current) return;
      var el = list.current.querySelector('[data-i="' + act + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }, [act, open]);
    // The list is portalled to <body> with fixed position, so no card, table or stacking context can cover or clip it.
    function measure() {
      var el = btn.current; if (!el) return null;
      var r = el.getBoundingClientRect(), vh = window.innerHeight, below = vh - r.bottom - 12, above = r.top - 12;
      var isUp = below < 240 && above > below;
      var host = el.closest('[dir]'), scope = el.closest('.site-scope'), dir = host ? host.getAttribute('dir') : (document.documentElement.getAttribute('dir') || 'rtl');
      var minW = p.size === 'sm' ? 90 : /ai-filter/.test(p.className || '') ? 220 : 200, vw = document.documentElement.clientWidth;
      var w = Math.min(Math.max(r.width, minW), vw - 16), left = dir === 'rtl' ? r.right - w : r.left;
      left = Math.max(8, Math.min(left, vw - w - 8));
      return { left: left, width: w, top: r.bottom + 6, bottom: vh - r.top + 6, up: isUp, max: Math.max(140, Math.min(340, (isUp ? above : below) - 6)),
        dir: dir, scope: !!scope };
    }
    function show() {
      if (p.disabled) return;
      var m = measure(); setPos(m); setUp(!!(m && m.up));
      setQ(''); setAct(Math.max(0, curIdx)); setOpen(true);
    }
    function close(refocus) { setOpen(false); setQ(''); if (refocus && btn.current) btn.current.focus(); }
    function pick(o) {
      if (!o || o.disabled) return;
      if (!controlled) setInner(o.value);
      if (p.onChange && String(o.value) !== String(value)) p.onChange({ target: { value: o.value, id: id, name: p.name }, currentTarget: { value: o.value }, value: o.value, option: o });
      close(true);
    }
    function move(d) { var n = shown.length; if (!n) return; var i = act; for (var k = 0; k < n; k++) { i = (i + d + n) % n; if (!shown[i].disabled) break; } setAct(i); }
    function key(e) {
      var k = e.key;
      if (!open) {
        if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter' || k === ' ') { e.preventDefault(); show(); }
        return;
      }
      if (k === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (k === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (k === 'Home') { e.preventDefault(); setAct(0); }
      else if (k === 'End') { e.preventDefault(); setAct(shown.length - 1); }
      else if (k === 'Enter' || (k === ' ' && !searchable)) { e.preventDefault(); pick(shown[act]); }
      else if (k === 'Escape') { e.preventDefault(); close(true); }
      else if (k === 'Tab') { close(false); }
      else if (!searchable && k.length === 1) {
        var t = typed.current, now = Date.now(); t.s = (now - t.t > 700 ? '' : t.s) + k.toLowerCase(); t.t = now;
        for (var i = 0; i < shown.length; i++) if (String(shown[i].label).toLowerCase().indexOf(t.s) === 0) { setAct(i); break; }
      }
    }
    var label = cur ? cur.label : (p.placeholder || L(p, 'اختر', 'Choose'));
    return h('div', { className: cx('ai-sel', open && 'open', up && 'up', p.size === 'sm' && 'ai-sel-sm', p.active && 'on', p.disabled && 'disabled', p.className), ref: wrap, style: p.style },
      h('button', { type: 'button', ref: btn, id: id, className: 'ai-sel-btn', role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': open, 'aria-controls': listId,
        'aria-label': p['aria-label'], 'aria-labelledby': p['aria-labelledby'], 'aria-describedby': p['aria-describedby'], 'aria-invalid': p['aria-invalid'], 'aria-required': p.required || undefined,
        'aria-activedescendant': open && act >= 0 && shown[act] ? listId + '-' + act : undefined, disabled: p.disabled, title: cur ? String(cur.label) : undefined,
        onClick: function () { open ? close(false) : show(); }, onKeyDown: key },
        h('span', { className: cx('ai-sel-v', !cur && 'ph') }, label),
        h(Icon, { name: 'chevron-down', className: 'ai-sel-c' })),
      p.name ? h('input', { type: 'hidden', name: p.name, value: value == null ? '' : value }) : null,
      open && pos ? portal(h('div', { ref: pop, dir: pos.dir, className: cx('ai-sel-pop', pos.up && 'up', p.size === 'sm' && 'ai-sel-pop-sm', p.className && p.className.split(' ').map(function (c) { return c + '-pop'; }).join(' '), pos.scope && 'site-scope'),
        style: { position: 'fixed', left: pos.left, width: pos.width, top: pos.up ? 'auto' : pos.top, bottom: pos.up ? pos.bottom : 'auto' } },
        searchable ? h('div', { className: 'ai-sel-q' }, h(Icon, { name: 'search' }),
          h('input', { autoFocus: true, className: 'ai-sel-qi', value: q, placeholder: L(p, 'ابحث في الاختيارات', 'Search options'), 'aria-label': L(p, 'ابحث في الاختيارات', 'Search options'),
            'aria-controls': listId, onChange: function (e) { setQ(e.target.value); setAct(0); }, onKeyDown: key })) : null,
        h('ul', { className: 'ai-sel-list', role: 'listbox', id: listId, ref: list, 'aria-label': p['aria-label'], style: { maxHeight: pos.max - (searchable ? 48 : 0) - 18 } },
          shown.length ? shown.map(function (o, i) {
            var on = String(o.value) === String(value);
            return h('li', { key: String(o.value), id: listId + '-' + i, 'data-i': i, role: 'option', 'aria-selected': on, 'aria-disabled': o.disabled || undefined,
              className: cx('ai-sel-o', on && 'sel', i === act && 'act', o.disabled && 'dis'),
              onPointerMove: function () { if (act !== i) setAct(i); }, onPointerDown: function (e) { e.preventDefault(); }, onClick: function () { pick(o); } },
              h('span', { className: 'ai-sel-ot' }, h('span', null, o.label), o.hint ? h('small', null, o.hint) : null),
              on ? h(Icon, { name: 'check', className: 'ai-sel-ck' }) : null);
          }) : h('li', { className: 'ai-sel-empty', role: 'presentation' }, L(p, 'لا توجد نتائج', 'No matches'))))) : null);
  }

  // Branded date picker: a field button + calendar popup (portalled like Select). Value is ISO 'YYYY-MM-DD'.
  // Week starts on Saturday, as in Egypt. onChange receives an event-like object: e.target.value.
  var DP_MONTHS = { ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  var DP_DAYS = { ar: ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'], en: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'] };
  var DP_DAYS_S = { ar: ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'], en: ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'] };
  function dpPad(n) { return (n < 10 ? '0' : '') + n; }
  function dpIso(d) { return d.getFullYear() + '-' + dpPad(d.getMonth() + 1) + '-' + dpPad(d.getDate()); }
  function dpParse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function dpAdd(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dpAddM(d, n) { var t = new Date(d.getFullYear(), d.getMonth() + n, 1), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), last)); }
  var dpSeq = 0;
  function DatePicker(p) {
    var autoId = useMemo(function () { return 'ai-dp-' + (++dpSeq); }, []);
    var id = p.id || autoId, gridId = id + '-grid', lg = lang(p), en = lg === 'en';
    var controlled = p.value !== undefined;
    var iv = useState(p.defaultValue || ''), inner = iv[0], setInner = iv[1];
    var value = controlled ? (p.value || '') : inner, sel = dpParse(value);
    var today = p.today ? dpParse(p.today) : new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var min = dpParse(p.min), max = dpParse(p.max);
    var ov = useState(false), open = ov[0], setOpen = ov[1];
    var fv = useState(sel || today), focus = fv[0], setFocus = fv[1];
    var vv = useState('days'), view = vv[0], setView = vv[1];
    var pv = useState(null), pos = pv[0], setPos = pv[1];
    var wrap = React.useRef(null), btn = React.useRef(null), pop = React.useRef(null);
    function off(d) { return (min && d < min) || (max && d > max); }
    function measure() {
      var el = btn.current; if (!el) return null;
      var r = el.getBoundingClientRect(), vh = window.innerHeight, vw = document.documentElement.clientWidth, H = 372, W = Math.min(304, vw - 16);
      var host = el.closest('[dir]'), dir = host ? host.getAttribute('dir') : (document.documentElement.getAttribute('dir') || 'rtl');
      var isUp = vh - r.bottom - 12 < H && r.top - 12 > vh - r.bottom - 12;
      var left = dir === 'rtl' ? r.right - W : r.left; left = Math.max(8, Math.min(left, vw - W - 8));
      return { left: left, width: W, top: r.bottom + 6, bottom: vh - r.top + 6, up: isUp, dir: dir, scope: !!el.closest('.site-scope') };
    }
    useEffect(function () {
      if (!open) return;
      function out(e) { if (wrap.current && !wrap.current.contains(e.target) && !(pop.current && pop.current.contains(e.target))) close(false); }
      function place() { setPos(measure()); }
      document.addEventListener('pointerdown', out); window.addEventListener('scroll', place, true); window.addEventListener('resize', place);
      return function () { document.removeEventListener('pointerdown', out); window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
    }, [open]);
    useEffect(function () {
      if (!open || !pop.current) return;
      var el = pop.current.querySelector(view === 'days' ? '.ai-dp-d[tabindex="0"]' : '.ai-dp-m[tabindex="0"]'); if (el) el.focus({ preventScroll: true });
    }, [open, view, focus]);
    function show() { if (p.disabled) return; setPos(measure()); setFocus(sel || (max && today > max ? max : min && today < min ? min : today)); setView('days'); setOpen(true); }
    function close(refocus) { setOpen(false); if (refocus && btn.current) btn.current.focus(); }
    function pick(d) {
      if (d && off(d)) return;
      var v = d ? dpIso(d) : '';
      if (!controlled) setInner(v);
      if (p.onChange && v !== value) p.onChange({ target: { value: v, id: id, name: p.name }, currentTarget: { value: v }, value: v, date: d });
      close(true);
    }
    function dayKey(e) {
      var k = e.key, d = null;
      if (k === 'ArrowRight') d = dpAdd(focus, en ? 1 : -1); else if (k === 'ArrowLeft') d = dpAdd(focus, en ? -1 : 1);
      else if (k === 'ArrowDown') d = dpAdd(focus, 7); else if (k === 'ArrowUp') d = dpAdd(focus, -7);
      else if (k === 'PageDown') d = dpAddM(focus, e.shiftKey ? 12 : 1); else if (k === 'PageUp') d = dpAddM(focus, e.shiftKey ? -12 : -1);
      else if (k === 'Home') d = dpAdd(focus, -((focus.getDay() + 1) % 7)); else if (k === 'End') d = dpAdd(focus, 6 - ((focus.getDay() + 1) % 7));
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(focus); return; }
      else if (k === 'Escape') { e.preventDefault(); close(true); return; }
      else if (k === 'Tab') return;
      if (d) { e.preventDefault(); setFocus(d); }
    }
    function monthKey(e) {
      var k = e.key, m = focus.getMonth(), n = null;
      if (k === 'ArrowRight') n = m + (en ? 1 : -1); else if (k === 'ArrowLeft') n = m + (en ? -1 : 1); else if (k === 'ArrowDown') n = m + 3; else if (k === 'ArrowUp') n = m - 3;
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); setView('days'); return; }
      else if (k === 'Escape') { e.preventDefault(); setView('days'); return; }
      if (n != null) { e.preventDefault(); setFocus(dpAddM(focus, n - m)); }
    }
    var y = focus.getFullYear(), mo = focus.getMonth();
    var first = new Date(y, mo, 1), lead = (first.getDay() + 1) % 7, start = dpAdd(first, -lead), cells = [];
    for (var i = 0; i < 42; i++) cells.push(dpAdd(start, i));
    var label = sel ? (p.format === 'long' ? sel.getDate() + ' ' + DP_MONTHS[lg][sel.getMonth()] + ' ' + sel.getFullYear() : value) : (p.placeholder || L(p, 'اختر التاريخ', 'Pick a date'));
    var same = function (a, b) { return a && b && a.getTime() === b.getTime(); };
    var navBtn = function (dir, lbl, fn) { return h('button', { type: 'button', className: 'ai-dp-nav', 'aria-label': lbl, onClick: fn }, h(Icon, { name: dir })); };
    var prevIcon = en ? 'chevron-left' : 'chevron-right', nextIcon = en ? 'chevron-right' : 'chevron-left';
    return h('div', { className: cx('ai-dp', open && 'open', p.disabled && 'disabled', p.className), ref: wrap, style: p.style },
      h('button', { type: 'button', ref: btn, id: id, className: 'ai-dp-btn', 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-label': p['aria-label'] ? p['aria-label'] + (sel ? ' ' + value : '') : undefined,
        'aria-describedby': p['aria-describedby'], 'aria-invalid': p['aria-invalid'], 'aria-required': p.required || undefined, disabled: p.disabled,
        onClick: function () { open ? close(false) : show(); }, onKeyDown: function (e) { if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(); } } },
        h(Icon, { name: 'calendar', className: 'ai-dp-ic' }),
        h('span', { className: cx('ai-dp-v', !sel && 'ph', sel && p.format !== 'long' && 'ai-mono') }, label),
        sel && p.format !== 'long' ? h('span', { className: 'ai-dp-wd' }, DP_DAYS[lg][(sel.getDay() + 1) % 7]) : null),
      p.name ? h('input', { type: 'hidden', name: p.name, value: value }) : null,
      open && pos ? portal(h('div', { ref: pop, dir: pos.dir, role: 'dialog', 'aria-modal': 'false', 'aria-label': L(p, 'اختيار التاريخ', 'Choose a date'), className: cx('ai-dp-pop', pos.up && 'up', pos.scope && 'site-scope'),
          style: { position: 'fixed', left: pos.left, width: pos.width, top: pos.up ? 'auto' : pos.top, bottom: pos.up ? pos.bottom : 'auto' } },
        h('div', { className: 'ai-dp-head' },
          navBtn(prevIcon, view === 'days' ? L(p, 'الشهر السابق', 'Previous month') : L(p, 'السنة السابقة', 'Previous year'), function () { setFocus(dpAddM(focus, view === 'days' ? -1 : -12)); }),
          h('button', { type: 'button', className: 'ai-dp-title', 'aria-live': 'polite', onClick: function () { setView(view === 'days' ? 'months' : 'days'); } },
            view === 'days' ? DP_MONTHS[lg][mo] + ' ' : null, h('span', { className: 'ai-mono' }, String(y)), h(Icon, { name: view === 'days' ? 'chevron-down' : 'chevron-up' })),
          navBtn(nextIcon, view === 'days' ? L(p, 'الشهر التالي', 'Next month') : L(p, 'السنة التالية', 'Next year'), function () { setFocus(dpAddM(focus, view === 'days' ? 1 : 12)); })),
        view === 'days' ? h('div', { className: 'ai-dp-grid', role: 'grid', id: gridId, 'aria-label': DP_MONTHS[lg][mo] + ' ' + y, onKeyDown: dayKey },
          h('div', { className: 'ai-dp-row ai-dp-wk', role: 'row' }, DP_DAYS_S[lg].map(function (d, k) { return h('span', { key: k, role: 'columnheader', 'aria-label': DP_DAYS[lg][k], className: k === 6 ? 'we' : undefined }, d); })),
          [0, 1, 2, 3, 4, 5].map(function (r) {
            return h('div', { key: r, className: 'ai-dp-row', role: 'row' }, cells.slice(r * 7, r * 7 + 7).map(function (d) {
              var isF = same(d, focus), isS = same(d, sel), isT = same(d, today), dis = off(d), outM = d.getMonth() !== mo;
              return h('button', { key: d.getTime(), type: 'button', role: 'gridcell', tabIndex: isF ? 0 : -1, 'aria-selected': isS, 'aria-current': isT ? 'date' : undefined, disabled: dis,
                'aria-label': DP_DAYS[lg][(d.getDay() + 1) % 7] + ' ' + d.getDate() + ' ' + DP_MONTHS[lg][d.getMonth()] + ' ' + d.getFullYear(),
                className: cx('ai-dp-d', outM && 'out', isS && 'sel', isT && 'today', isF && 'foc', d.getDay() === 5 && 'we'),
                onClick: function () { setFocus(d); pick(d); } }, String(d.getDate()));
            }));
          })) :
        h('div', { className: 'ai-dp-months', role: 'grid', onKeyDown: monthKey }, [0, 1, 2, 3].map(function (r) {
          return h('div', { key: r, role: 'row', className: 'ai-dp-mrow' }, [0, 1, 2].map(function (c) {
            var m = r * 3 + c, isF = m === mo, isS = sel && sel.getFullYear() === y && sel.getMonth() === m;
            return h('button', { key: m, type: 'button', role: 'gridcell', tabIndex: isF ? 0 : -1, 'aria-selected': !!isS, className: cx('ai-dp-m', isS && 'sel', isF && 'foc'),
              onClick: function () { setFocus(dpAddM(focus, m - mo)); setView('days'); } }, DP_MONTHS[lg][m]);
          }));
        })),
        h('div', { className: 'ai-dp-foot' },
          h('button', { type: 'button', className: 'ai-dp-link', disabled: off(today), onClick: function () { pick(today); } }, L(p, 'اليوم', 'Today'), ' ', h('span', { className: 'ai-mono' }, dpIso(today))),
          p.clearable === false || !sel ? null : h('button', { type: 'button', className: 'ai-dp-link muted', onClick: function () { pick(null); } }, L(p, 'مسح', 'Clear'))))) : null);
  }

  var fieldId = 0;
  function Field(p) {
    var id = useMemo(function () { return p.id || ('ai-f-' + (++fieldId)); }, [p.id]);
    var control;
    var common = { id: id, 'aria-invalid': p.error ? 'true' : undefined, 'aria-describedby': (p.hint || p.error) ? id + '-h' : undefined, required: p.required, disabled: p.disabled };
    if (p.options) {
      control = h(Select, { id: id, options: p.options, value: p.value, defaultValue: p.defaultValue, onChange: p.onChange, name: p.name, disabled: p.disabled, required: p.required, placeholder: p.placeholder, searchable: p.searchable, lang: p.lang,
        'aria-invalid': common['aria-invalid'], 'aria-describedby': common['aria-describedby'] });
    } else if (p.type === 'date') {
      control = h(DatePicker, { id: id, value: p.value, defaultValue: p.defaultValue, onChange: p.onChange, name: p.name, disabled: p.disabled, required: p.required, placeholder: p.placeholder, min: p.min, max: p.max, lang: p.lang,
        'aria-invalid': common['aria-invalid'], 'aria-describedby': common['aria-describedby'] });
    } else {
      control = h('input', Object.assign({ className: cx('ai-input', p.mono && 'ai-mono'), type: p.type || 'text', placeholder: p.placeholder, defaultValue: p.defaultValue, onChange: p.onChange, dir: p.mono ? 'ltr' : undefined }, common));
    }
    return h('div', { className: cx('ai-field', p.error && 'ai-field-error') },
      h('label', { className: 'ai-field-label', htmlFor: id }, p.label, p.required ? h('span', { className: 'ai-req', 'aria-hidden': 'true' }, '*') : null),
      control,
      (p.error || p.hint) ? h('div', { className: 'ai-field-hint', id: id + '-h' }, p.error || p.hint) : null);
  }

  function StatCard(p) {
    return h('div', { className: 'ai-card ai-stat' },
      h('div', { className: 'ai-stat-label' }, p.icon ? h(Icon, { name: p.icon }) : null, p.label),
      h('div', { className: 'ai-stat-value' }, p.value),
      p.foot ? h('div', { className: 'ai-stat-foot' }, p.foot) : null);
  }

  // Interactive table: search, column filters, sort, selection + bulk actions, row actions menu,
  // expandable detail rows, column visibility, density and page size. Every dashboard list uses it.
  function cellText(c, r) { var v = c.filterValue ? c.filterValue(r) : r[c.key]; return v == null ? '' : String(v); }
  function DataTable(p) {
    var cols = p.columns || [], rows = p.rows || [];
    var en = lang(p) === 'en';
    var s1 = useState(''), q = s1[0], setQ = s1[1];
    var s2 = useState(0), page = s2[0], setPage = s2[1];
    var s3 = useState(null), sort = s3[0], setSort = s3[1];
    var s4 = useState(p.pageSize || 5), size = s4[0], setSize = s4[1];
    var s5 = useState({}), sel = s5[0], setSel = s5[1];
    var s6 = useState(p.hiddenColumns || {}), hidden = s6[0], setHidden = s6[1];
    var s7 = useState({}), filters = s7[0], setFilters = s7[1];
    var s8 = useState(!!p.dense), dense = s8[0], setDense = s8[1];
    var s9 = useState(null), open = s9[0], setOpen = s9[1];
    var s10 = useState(null), menu = s10[0], setMenu = s10[1];
    var s11 = useState(false), colMenu = s11[0], setColMenu = s11[1];
    useEffect(function () {
      function out(e) { if (!e.target.closest || !e.target.closest('.ai-pop-wrap')) { setMenu(null); setColMenu(false); } }
      function key(e) { if (e.key === 'Escape') { setMenu(null); setColMenu(false); } }
      document.addEventListener('mousedown', out); document.addEventListener('keydown', key);
      return function () { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', key); };
    }, []);
    var idOf = function (r, i) { return r.id != null ? String(r.id) : 'r' + i; };
    var keyed = rows.map(function (r, i) { return { r: r, id: idOf(r, i) }; });
    var filterCols = cols.filter(function (c) { return c.filter; });
    var filtered = keyed.filter(function (x) {
      for (var k in filters) { if (filters[k] == null) continue; var c = cols.filter(function (cc) { return cc.key === k; })[0]; if (c && cellText(c, x.r) !== filters[k]) return false; }
      if (!q) return true;
      var t = q.toLowerCase();
      return cols.some(function (c) { return cellText(c, x.r).toLowerCase().indexOf(t) !== -1; });
    });
    if (sort) {
      var sc = cols.filter(function (c) { return c.key === sort.key; })[0];
      filtered = filtered.slice().sort(function (a, b) {
        var x = sc ? cellText(sc, a.r) : '', y = sc ? cellText(sc, b.r) : '';
        var nx = parseFloat(x.replace(/[,%]/g, '')), ny = parseFloat(y.replace(/[,%]/g, ''));
        var c = (!isNaN(nx) && !isNaN(ny) && /^[\d.,%\s-]+$/.test(x) && /^[\d.,%\s-]+$/.test(y)) ? nx - ny : x.localeCompare(y, lang(p));
        return sort.dir === 'asc' ? c : -c;
      });
    }
    var vis = cols.filter(function (c) { return !hidden[c.key]; });
    var pages = Math.max(1, Math.ceil(filtered.length / size));
    var cur = Math.min(page, pages - 1);
    var shown = filtered.slice(cur * size, cur * size + size);
    var from = filtered.length ? cur * size + 1 : 0, to = cur * size + shown.length;
    var selectable = !!p.selectable;
    var selIds = Object.keys(sel).filter(function (k) { return sel[k]; });
    var selRows = keyed.filter(function (x) { return sel[x.id]; }).map(function (x) { return x.r; });
    var allOn = filtered.length > 0 && filtered.every(function (x) { return sel[x.id]; });
    var someOn = !allOn && filtered.some(function (x) { return sel[x.id]; });
    var active = q || Object.keys(filters).some(function (k) { return filters[k] != null; });
    var span = vis.length + (selectable ? 1 : 0) + (p.renderDetail ? 1 : 0) + (p.rowActions ? 1 : 0);
    function toggleAll() { var o = {}; if (!allOn) filtered.forEach(function (x) { o[x.id] = true; }); setSel(o); }
    function toggleOne(id) { var o = Object.assign({}, sel); o[id] = !o[id]; setSel(o); }
    function clearAll() { setQ(''); setFilters({}); setPage(0); }
    function checkbox(checked, mixed, label, onChange) {
      return h('input', { type: 'checkbox', className: 'ai-check', checked: checked, 'aria-checked': mixed ? 'mixed' : checked, 'aria-label': label,
        ref: function (el) { if (el) el.indeterminate = !!mixed; }, onChange: onChange, onClick: function (e) { e.stopPropagation(); } });
    }
    var bulk = selIds.length && p.bulkActions ? p.bulkActions(selRows, function () { setSel({}); }) : null;
    // Cards when the columns do not fit: the table remembers its natural width and switches to cards whenever the space is narrower (always below 640px).
    var secRef = React.useRef(null), natural = React.useRef(0), cdv = useState(false), cards = cdv[0], setCards = cdv[1];
    useEffect(function () {
      var el = secRef.current; if (!el) return;
      function check() {
        var avail = el.clientWidth, tb = el.querySelector('table');
        if (!el.classList.contains('ai-cards') && tb) natural.current = tb.scrollWidth;
        var want = avail < 640 || natural.current > avail + 1;
        setCards(function (c) { return c === want ? c : want; });
      }
      check();
      if (!window.ResizeObserver) return;
      var ro = new ResizeObserver(check); ro.observe(el);
      return function () { ro.disconnect(); };
    }, [vis.length, rows.length, dense, shown.length]);
    return h('section', { ref: secRef, className: cx('ai-table', dense && 'ai-dense', cards && 'ai-cards'), 'aria-label': p.title },
      h('div', { className: 'ai-table-bar' },
        p.title ? h('h3', { className: 'ai-table-title' }, p.title, h('span', { className: 'ai-table-n ai-mono' }, String(rows.length))) : null,
        h('div', { className: 'ai-row', style: { flex: '1 1 auto', justifyContent: 'flex-end' } },
          p.searchable === false ? null : h('div', { className: 'ai-search' }, h(Icon, { name: 'search' }),
            h('input', { className: 'ai-input', type: 'text', role: 'searchbox', placeholder: p.searchPlaceholder || L(p, 'بحث في الجدول', 'Search the table'), 'aria-label': L(p, 'بحث', 'Search'), value: q, onChange: function (e) { setQ(e.target.value); setPage(0); } }),
            q ? h('button', { type: 'button', className: 'ai-search-x', 'aria-label': L(p, 'مسح البحث', 'Clear search'), onClick: function () { setQ(''); } }, h(Icon, { name: 'x' })) : null),
          filterCols.map(function (c) {
            var opts = []; keyed.forEach(function (x) { var v = cellText(c, x.r); if (v && opts.indexOf(v) === -1) opts.push(v); });
            return h(Select, { key: c.key, className: 'ai-filter', active: filters[c.key] != null, 'aria-label': L(p, 'تصفية حسب ', 'Filter by ') + c.label, value: filters[c.key] == null ? '' : filters[c.key], lang: p.lang,
              options: [{ value: '', label: (en ? 'All: ' : 'كل ') + c.label }].concat(opts.map(function (v) { return { value: v, label: v }; })),
              onChange: function (e) { var o = Object.assign({}, filters); o[c.key] = e.target.value === '' ? null : e.target.value; setFilters(o); setPage(0); } });
          }),
          p.columnToggle === false ? null : h('div', { className: 'ai-pop-wrap' },
            h('button', { type: 'button', className: 'ai-tbtn', 'aria-label': L(p, 'الأعمدة', 'Columns'), title: L(p, 'إظهار وإخفاء الأعمدة', 'Show and hide columns'), 'aria-expanded': colMenu, onClick: function () { setColMenu(!colMenu); } }, h(Icon, { name: 'columns-3' })),
            colMenu ? h('div', { className: 'ai-menu ai-colmenu', role: 'menu' }, h('div', { className: 'ai-menu-h' }, L(p, 'الأعمدة الظاهرة', 'Visible columns')),
              cols.filter(function (c) { return c.label; }).map(function (c) {
                return h('label', { key: c.key, className: 'ai-menu-i' }, h('input', { type: 'checkbox', className: 'ai-check', checked: !hidden[c.key], disabled: !hidden[c.key] && vis.length <= 1,
                  onChange: function () { var o = Object.assign({}, hidden); o[c.key] = !o[c.key]; setHidden(o); } }), c.label);
              })) : null),
          h('button', { type: 'button', className: 'ai-tbtn', 'aria-pressed': dense, title: dense ? L(p, 'عرض مريح', 'Comfortable rows') : L(p, 'عرض مضغوط', 'Compact rows'), 'aria-label': L(p, 'كثافة الصفوف', 'Row density'), onClick: function () { setDense(!dense); } }, h(Icon, { name: 'rows-3' })),
          p.onExport !== null ? h(Button, { variant: 'outline', icon: 'download', onClick: function () { p.onExport && p.onExport(selRows.length ? selRows : filtered.map(function (x) { return x.r; })); } }, selIds.length ? L(p, 'تصدير المحدد', 'Export selected') : L(p, 'تصدير Excel', 'Export Excel')) : null,
          p.actions || null)),
      selIds.length ? h('div', { className: 'ai-bulk', role: 'region', 'aria-label': L(p, 'إجراءات على المحدد', 'Actions on selection') },
        h('span', { className: 'ai-bulk-n' }, h('b', { className: 'ai-mono' }, String(selIds.length)), L(p, ' محدد', ' selected')),
        h('div', { className: 'ai-row' }, bulk, h(Button, { variant: 'ghost', size: 'sm', onClick: function () { setSel({}); } }, L(p, 'إلغاء التحديد', 'Clear selection')))) : null,
      active ? h('div', { className: 'ai-chips' },
        q ? h('button', { type: 'button', className: 'ai-chip', onClick: function () { setQ(''); } }, L(p, 'بحث: ', 'Search: ') + q, h(Icon, { name: 'x' })) : null,
        Object.keys(filters).filter(function (k) { return filters[k] != null; }).map(function (k) {
          var c = cols.filter(function (cc) { return cc.key === k; })[0];
          return h('button', { key: k, type: 'button', className: 'ai-chip', onClick: function () { var o = Object.assign({}, filters); o[k] = null; setFilters(o); } }, (c ? c.label : k) + ': ' + filters[k], h(Icon, { name: 'x' }));
        }),
        h('button', { type: 'button', className: 'ai-link-btn', onClick: clearAll }, L(p, 'مسح الكل', 'Clear all'))) : null,
      h('div', { className: 'ai-table-scroll' },
        h('table', null,
          h('thead', null, h('tr', null,
            p.renderDetail ? h('th', { className: 'ai-th-icon', 'aria-label': L(p, 'تفاصيل', 'Details') }) : null,
            selectable ? h('th', { className: 'ai-th-icon' }, checkbox(allOn, someOn, L(p, 'تحديد الكل', 'Select all'), toggleAll)) : null,
            vis.map(function (c) {
              if (p.sortable === false || c.sortable === false || !c.label) return h('th', { key: c.key, scope: 'col' }, c.label);
              var on = sort && sort.key === c.key;
              return h('th', { key: c.key, scope: 'col', 'aria-sort': on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none' },
                h('button', { type: 'button', className: 'ai-th-sort', onClick: function () { setSort(on && sort.dir === 'asc' ? { key: c.key, dir: 'desc' } : on && sort.dir === 'desc' ? null : { key: c.key, dir: 'asc' }); setPage(0); } },
                  c.label, h('span', { className: 'ai-sort-mark', 'aria-hidden': 'true' }, on ? (sort.dir === 'asc' ? '▲' : '▼') : '↕')));
            }),
            p.rowActions ? h('th', { className: 'ai-th-icon', 'aria-label': L(p, 'إجراءات', 'Actions') }) : null)),
          h('tbody', null, shown.length ? shown.map(function (x) {
            var leadCol = vis.filter(function (c) { return /^(name|n|title|holder|client|fac)$/.test(c.key); })[0] || vis[0];
            var r = x.r, id = x.id, isOpen = open === id, acts = p.rowActions ? p.rowActions(r) : null;
            var tr = h('tr', { key: id, className: cx(p.onRowClick && 'ai-tr-click', sel[id] && 'ai-tr-sel', isOpen && 'ai-tr-open'), tabIndex: p.onRowClick ? 0 : undefined,
              onClick: p.onRowClick ? function (e) { if (!e.target.closest('button,a,input,select,label,.ai-pop-wrap')) p.onRowClick(r); } : undefined,
              onKeyDown: p.onRowClick ? function (e) { if (e.key === 'Enter' && e.target === e.currentTarget) p.onRowClick(r); } : undefined },
              p.renderDetail ? h('td', { className: 'ai-td-icon ai-td-exp' }, h('button', { type: 'button', className: 'ai-expand', 'aria-expanded': isOpen, 'aria-label': isOpen ? L(p, 'إخفاء التفاصيل', 'Hide details') : L(p, 'عرض التفاصيل', 'Show details'), onClick: function () { setOpen(isOpen ? null : id); } }, h(Icon, { name: isOpen ? 'chevron-up' : 'chevron-down' }))) : null,
              selectable ? h('td', { className: 'ai-td-icon ai-td-chk' }, checkbox(!!sel[id], false, L(p, 'تحديد الصف', 'Select row'), function () { toggleOne(id); })) : null,
              vis.map(function (c) { var v = c.render ? c.render(r) : r[c.key]; return h('td', { key: c.key, className: cx(c.mono && 'ai-mono', c === leadCol && 'ai-td-lead'), 'data-label': c.label || undefined }, v); }),
              acts ? h('td', { className: 'ai-td-icon ai-td-act' }, h('div', { className: 'ai-pop-wrap' },
                h('button', { type: 'button', className: 'ai-tbtn sm', 'aria-label': L(p, 'إجراءات الصف', 'Row actions'), 'aria-haspopup': 'menu', 'aria-expanded': menu === id, onClick: function () { setMenu(menu === id ? null : id); } }, h(Icon, { name: 'ellipsis-vertical' })),
                menu === id ? h('div', { className: 'ai-menu ai-rowmenu', role: 'menu' }, acts.filter(Boolean).map(function (a, i) {
                  return a === '-' ? h('div', { key: i, className: 'ai-menu-sep', role: 'separator' }) :
                    h('button', { key: i, type: 'button', role: 'menuitem', className: cx('ai-menu-i', a.danger && 'danger'), disabled: a.disabled, onClick: function () { setMenu(null); a.onClick && a.onClick(r); } }, a.icon ? h(Icon, { name: a.icon }) : null, a.label);
                })) : null)) : null);
            if (!isOpen || !p.renderDetail) return tr;
            return [tr, h('tr', { key: id + '-d', className: 'ai-tr-detail' }, h('td', { colSpan: span }, h('div', { className: 'ai-detail' }, p.renderDetail(r))))];
          }) : h('tr', null, h('td', { colSpan: span, className: 'ai-table-empty' },
            h('div', null, p.emptyText || L(p, 'لا توجد نتائج مطابقة.', 'No matching records.')),
            active ? h('button', { type: 'button', className: 'ai-link-btn', onClick: clearAll }, L(p, 'مسح البحث والفلاتر', 'Clear search and filters')) : null))))),
      h('div', { className: 'ai-table-foot' },
        h('span', null, L(p, 'عرض ', 'Showing '), h('span', { className: 'ai-mono' }, from + '–' + to), L(p, ' من ', ' of '), h('span', { className: 'ai-mono' }, String(filtered.length)),
          filtered.length !== rows.length ? h('span', null, L(p, ' (من إجمالي ', ' (of '), h('span', { className: 'ai-mono' }, String(rows.length)), ')') : null),
        h('div', { className: 'ai-row' },
          h('div', { className: 'ai-size' }, h('span', { id: 'ai-size-l' }, L(p, 'صفوف', 'Rows')), h(Select, { size: 'sm', className: 'ai-size-sel', 'aria-label': L(p, 'عدد الصفوف', 'Rows per page'), value: String(size), lang: p.lang,
            options: [5, 10, 25, 50].concat([5, 10, 25, 50].indexOf(size) === -1 ? [size] : []).sort(function (a, b) { return a - b; }).map(function (n) { return { value: String(n), label: String(n) }; }), onChange: function (e) { setSize(Number(e.target.value)); setPage(0); } })),
          h('div', { className: 'ai-pager' },
            h('button', { type: 'button', 'aria-label': L(p, 'الصفحة السابقة', 'Previous page'), disabled: cur === 0, onClick: function () { setPage(cur - 1); } }, h(Icon, { name: en ? 'chevron-left' : 'chevron-right' })),
            Array.from({ length: pages }, function (_, i) { return h('button', { key: i, type: 'button', 'aria-current': i === cur ? 'page' : undefined, onClick: function () { setPage(i); } }, String(i + 1)); }),
            h('button', { type: 'button', 'aria-label': L(p, 'الصفحة التالية', 'Next page'), disabled: cur >= pages - 1, onClick: function () { setPage(cur + 1); } }, h(Icon, { name: en ? 'chevron-right' : 'chevron-left' }))))));
  }

  var ISSUE_STEPS = ['إدخال البيانات', 'مراجعة السجل', 'توليد الأرقام', 'توليد PDF', 'الاعتماد والإتاحة', 'التحقق الإلكتروني'];
  var ISSUE_STEPS_EN = ['Enter data', 'Review record', 'Generate numbers', 'Generate PDF', 'Approve & publish', 'Online verification'];
  function IssueStepper(p) {
    var steps = p.steps || (lang(p) === 'en' ? ISSUE_STEPS_EN : ISSUE_STEPS), current = p.current == null ? 0 : p.current;
    return h('ol', { className: 'ai-steps', 'aria-label': p.label || L(p, 'رحلة إصدار الوثيقة', 'Document issuing journey') }, steps.map(function (s, i) {
      var state = i < current ? 'done' : (i === current ? 'current' : 'todo');
      return h('li', { key: i, className: cx('ai-step', 'ai-step-' + state, p.onStepClick && i < current && 'ai-step-link'), 'aria-current': state === 'current' ? 'step' : undefined, onClick: p.onStepClick && i < current ? function () { p.onStepClick(i); } : undefined },
        h('span', { className: 'ai-step-dot' }, state === 'done' ? h(Icon, { name: 'check' }) : String(i + 1)),
        h('span', { className: 'ai-step-label' }, s));
    }));
  }

  var VERIFY = {
    valid: { icon: 'shield-check', title: 'وثيقة سارية', sub: 'صادرة من AIAETAR ومسجلة في سجل الوثائق.' },
    superseded: { icon: 'refresh-cw', title: 'وثيقة مستبدلة', sub: 'صدرت وثيقة أحدث بدل هذه الوثيقة.' },
    revoked: { icon: 'ban', title: 'وثيقة ملغاة', sub: 'أُلغيت هذه الوثيقة، وسجلها محفوظ.' },
    suspended: { icon: 'circle-pause', title: 'وثيقة معلّقة مؤقتاً', sub: 'الوثيقة موقوفة مؤقتاً بقرار موثق من المعهد، وممكن ترجع سارية.' },
    expired: { icon: 'hourglass', title: 'وثيقة منتهية الصلاحية', sub: 'كانت صادرة وسارية، وفترة صلاحيتها انتهت.' },
    notfound: { icon: 'triangle-alert', title: 'لا توجد وثيقة بهذا الرقم', sub: 'راجع الرقم أو امسح رمز QR مرة أخرى.' }
  };
  var VERIFY_EN = {
    valid: { title: 'Valid document', sub: 'Issued by AIAETAR and recorded in the document register.' },
    superseded: { title: 'Superseded document', sub: 'A newer document was issued in place of this one.' },
    revoked: { title: 'Revoked document', sub: 'This document was revoked. Its record is kept.' },
    suspended: { title: 'Suspended document', sub: 'Temporarily suspended by a documented decision of the institute; it may be reinstated.' },
    expired: { title: 'Expired document', sub: 'It was issued and valid; its validity period has ended.' },
    notfound: { title: 'No document with this number', sub: 'Check the number or scan the QR code again.' }
  };
  function VerifyResult(p) {
    var s = VERIFY[p.status] ? p.status : 'notfound', v = lang(p) === 'en' ? Object.assign({}, VERIFY[s], VERIFY_EN[s]) : VERIFY[s], r = p.record || {};
    var rows = s === 'notfound' ? [] : [
      [L(p, 'رقم الوثيقة', 'Document no.'), h('span', { className: 'ai-mono' }, r.number)],
      [L(p, 'اسم الحاصل', 'Holder'), r.name],
      [L(p, 'نوع الوثيقة', 'Document type'), r.type],
      [L(p, 'البرنامج', 'Programme'), r.program],
      [L(p, 'تاريخ الإصدار', 'Issue date'), h('span', { className: 'ai-mono' }, r.issued)],
      [L(p, 'الجهة المصدرة', 'Issuer'), r.issuer || 'AIAETAR']
    ].filter(function (x) { return x[1]; });
    return h('section', { className: cx('ai-verify', 'ai-verify-' + s), 'aria-live': 'polite' },
      h('div', { className: 'ai-verify-head' },
        h('div', { className: 'ai-verify-mark' }, h(Icon, { name: v.icon })),
        h('div', null, h('h3', { className: 'ai-verify-title' }, v.title), h('p', { className: 'ai-verify-sub' }, v.sub)),
        s !== 'notfound' ? h('div', { style: { marginInlineStart: 'auto' } }, h(StatusBadge, { status: s })) : null),
      rows.length ? h('dl', null, rows.map(function (x, i) { return [h('dt', { key: 't' + i }, x[0]), h('dd', { key: 'd' + i }, x[1])]; })) : null,
      p.note ? h('p', { className: 'ai-verify-note' }, p.note) : null);
  }

  // Deterministic stand-in for a QR code: real QR is generated server-side from the verify URL.
  function qrCells(seed) {
    var cells = [], x = 0;
    for (var i = 0; i < seed.length; i++) x = (x * 31 + seed.charCodeAt(i)) >>> 0;
    for (var r = 0; r < 11; r++) for (var c = 0; c < 11; c++) {
      var finder = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
      var on;
      if (finder) { on = true; }
      else { x = (x * 1103515245 + 12345) >>> 0; on = (x >>> 16) % 2 === 0; }
      cells.push(on);
    }
    return cells;
  }
  // Real, scannable QR (needs the qrcode-generator library as window.qrcode). Error correction H, so the seal can sit in the centre.
  function qrMatrix(text) {
    var Q = window.qrcode; if (!Q || !text) return null;
    try { var q = Q(0, 'H'); q.addData(text); q.make(); var n = q.getModuleCount(), m = [];
      for (var r = 0; r < n; r++) { var row = []; for (var c = 0; c < n; c++) row.push(q.isDark(r, c)); m.push(row); } return m; } catch (e) { return null; }
  }
  function QRCode(p) {
    var m = qrMatrix(p.value);
    var label = p.label || L(p, 'رمز QR للتحقق من الوثيقة', 'QR code to verify the document');
    if (!m) return h('figure', { className: cx('ai-qr', 'ai-qr-missing', p.className) }, h('div', { className: 'ai-qr-box', role: 'img', 'aria-label': label }, h(Icon, { name: 'qr-code' })));
    var n = m.length, z = 4, S = n + z * 2, d = '';
    var ls = p.logoSrc ? Math.max(5, Math.round(n * 0.24)) : 0; if (ls && (ls % 2) !== (n % 2)) ls++;
    var lo = (n - ls) / 2;
    function eye(r, c) { return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7); }
    function logoCell(r, c) { return ls && r >= lo - 1 && r <= lo + ls && c >= lo - 1 && c <= lo + ls; }
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c] && !eye(r, c) && !logoCell(r, c)) d += 'M' + (c + z) + ' ' + (r + z) + 'h1v1h-1z';
    var eyes = [[0, 0], [0, n - 7], [n - 7, 0]].map(function (e, i) {
      var x = e[1] + z, y = e[0] + z;
      return h('g', { key: i, className: 'ai-qr-eye' },
        h('rect', { className: 'ai-qr-eo', x: x + 0.5, y: y + 0.5, width: 6, height: 6, rx: 1.7 }),
        h('rect', { className: 'ai-qr-ei', x: x + 2, y: y + 2, width: 3, height: 3, rx: 0.9 }));
    });
    return h('figure', { className: cx('ai-qr', p.className) },
      h('svg', { viewBox: '0 0 ' + S + ' ' + S, role: 'img', 'aria-label': label, xmlns: 'http://www.w3.org/2000/svg' },
        h('rect', { className: 'ai-qr-bg', x: 0, y: 0, width: S, height: S, rx: p.square ? 0 : 2 }),
        h('path', { className: 'ai-qr-m', d: d, shapeRendering: 'crispEdges' }),
        eyes,
        ls ? h('g', null,
          h('rect', { className: 'ai-qr-bg', x: lo + z - 0.6, y: lo + z - 0.6, width: ls + 1.2, height: ls + 1.2, rx: (ls + 1.2) / 2 }),
          h('image', { href: p.logoSrc, x: lo + z, y: lo + z, width: ls, height: ls, preserveAspectRatio: 'xMidYMid meet' })) : null),
      p.caption ? h('figcaption', null, p.caption) : null);
  }

  // Certificate ornament: diagonal metallic bands (gold + navy) at the corners, a white card on top with a gold metallic rule and a navy hairline.
  var CERT_SEQ = 0;
  function certOrnament(fam, uid) {
    var W = 2970, H = 2100, ind = fam === 'individual';
    var met = ['#9a6c3a', '#ebd190', '#c4854a', '#f5e6b8', '#b98251'];
    var gid = 'aicm' + uid;
    var grad = '<linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' + met.map(function (c, k) { return '<stop offset="' + (k / (met.length - 1)) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient>';
    function stripe(d1, d2, fill) { var s = .72; return '<polygon points="' + d1 + ',0 ' + d2 + ',0 0,' + (d2 * s) + ' 0,' + (d1 * s) + '" fill="' + fill + '"/>'; }
    var gold = 'url(#' + gid + ')', navy = '#0c2c59', acc2 = '#c4854a';
    var tl = ind ? stripe(0, 360, gold) + stripe(360, 640, navy) + stripe(668, 712, gold) + stripe(740, 760, acc2)
             : stripe(0, 380, navy) + stripe(380, 600, gold) + stripe(628, 680, navy) + stripe(708, 730, acc2);
    var tr = '<polygon points="' + (W - 760) + ',0 ' + W + ',0 ' + W + ',560" fill="' + navy + '"/>' +
      '<polygon points="' + (W - 860) + ',0 ' + (W - 800) + ',0 ' + W + ',590 ' + W + ',634" fill="' + gold + '"/>';
    var micro = Array(40).join('AIAETAR · QMS · IMS · VERIFIED RECORD · ');
    var cx = 38, cy = 32, cw = W - 76, ch = H - 64, rot = '<g transform="rotate(180 ' + (W / 2) + ' ' + (H / 2) + ')">';
    return '<svg class="ai-cert-orn" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>' + grad +
      '<filter id="' + gid + 's" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#0c1a33" flood-opacity=".22"/></filter>' +
      '<clipPath id="' + gid + 'c"><rect x="' + (cx + 40) + '" y="' + cy + '" width="' + (cw - 80) + '" height="' + ch + '"/></clipPath></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="#eef1f5"/>' +
      '<g>' + tl + '</g>' + rot + tl + '</g><g>' + tr + '</g>' + rot + tr + '</g>' +
      '<rect x="' + cx + '" y="' + cy + '" width="' + cw + '" height="' + ch + '" fill="#fdfcf8" filter="url(#' + gid + 's)"/>' +
      '<rect x="' + (cx + 20) + '" y="' + (cy + 20) + '" width="' + (cw - 40) + '" height="' + (ch - 40) + '" fill="none" stroke="' + gold + '" stroke-width="6"/>' +
      '<rect x="' + (cx + 30) + '" y="' + (cy + 30) + '" width="' + (cw - 60) + '" height="' + (ch - 60) + '" fill="none" stroke="' + navy + '" stroke-width="1.5" opacity=".55"/>' +
      '<g clip-path="url(#' + gid + 'c)"><text x="' + (W / 2) + '" y="' + (cy + ch - 22) + '" font-size="10" text-anchor="middle">' + micro + '</text></g></svg>';
  }
  var CERT_WM = { low: ['.07', '.045'], mid: ['.12', '.075'], high: ['.18', '.11'] };
  var CERT_STAMP = { revoked: 'ملغاة', superseded: 'إصدار أقدم', draft: 'مسودة', suspended: 'معلّقة', expired: 'منتهية' };
  function CertificateTemplate(p) {
    var uid = useMemo(function () { return ++CERT_SEQ; }, []);
    var fam = p.family === 'institution' ? 'institution' : 'individual';
    var orn = useMemo(function () { return certOrnament(fam, uid); }, [fam, uid]);
    var wm = CERT_WM[p.watermark || 'mid'] || CERT_WM.mid;
    var number = p.number || 'AIAETAR-TRN-001';
    var verifyUrl = p.verifyUrl || ('https://aiaetar.com/ar/verify/' + (p.verifyCode || number.replace(/^AIAETAR-/, '')));
    var partners = p.partners || [];
    var signs = p.signs || [['المدير التنفيذي للمعهد', 'AIAETAR – QMS – IMS'], ['لجنة الاعتماد', 'AIAETAR']];
    function logo(x, main, k) {
      if (!x && !main) return h('div', { key: k, className: 'ai-cert-logo ai-cert-logo-empty', 'aria-hidden': 'true' });
      return h('div', { key: k, className: cx('ai-cert-logo', main && 'main') }, x && x.src ? h('img', { src: x.src, alt: x.alt || x.label || '' }) : h('i', { className: 'ai-cert-logo-ph' }), x && x.label ? h('span', null, x.label) : null);
    }
    var lines = (p.lines || []).map(function (l, k) {
      if (l && typeof l === 'object' && !React.isValidElement(l) && 'text' in l) return h('div', { key: k, className: l.strong ? 'ai-cert-strong' : 'ai-cert-line' }, l.text);
      return h('div', { key: k, className: 'ai-cert-line' }, l);
    });
    var cells = p.cells && p.cells.length ? h('div', { className: 'ai-cert-details' }, p.cells.map(function (c, k) {
      var val = Array.isArray(c.value) ? h('div', { className: 'ai-cert-chips' }, c.value.map(function (v, n) { return h('span', { key: n }, v); })) : h('b', { className: c.mono ? 'm' : undefined }, c.value);
      return h('div', { key: k, className: 'ai-cert-cell' }, h('i', null, c.label), val);
    })) : null;
    var stamp = CERT_STAMP[p.status];
    return h('article', { className: cx('ai-cert', 'ai-cert-' + fam, p.guides === false && 'ai-cert-noguides', p.className), dir: 'rtl', lang: 'ar',
        'aria-label': (p.title || 'شهادة') + (p.name ? ' – ' + p.name : ''), style: { '--wm-g': wm[0], '--wm-s': wm[1] } },
      h('div', { className: 'ai-cert-ornw', dangerouslySetInnerHTML: { __html: orn } }),
      p.patternSrc ? h('div', { className: 'ai-cert-guil', style: { backgroundImage: 'url(' + p.patternSrc + ')' } }) : null,
      p.logoSrc ? h('div', { className: 'ai-cert-wm', style: { backgroundImage: 'url(' + p.logoSrc + ')' } }) : null,
      h('div', { className: 'ai-cert-wm-text', 'aria-hidden': 'true' }, 'AIAETAR'),
      h('div', { className: 'ai-cert-body' },
        h('div', { className: 'ai-cert-logos' },
          logo(partners[0], false, 'a'),
          logo({ src: p.logoSrc, alt: 'شارة AIAETAR', label: p.instLabel || 'المعهد الأمريكي للدراسات التطبيقية للسياحة والبحوث الإدارية' }, true, 'm'),
          logo(partners[1], false, 'b')),
        h('div', { className: 'ai-cert-head' },
          p.eyebrow ? h('div', { className: 'ai-cert-eyebrow' }, p.eyebrow) : null,
          h('h2', { className: 'ai-cert-title' }, p.title || 'شهادة إتمام برنامج تدريبي'),
          h('span', { className: 'ai-cert-div', 'aria-hidden': 'true' }, h('i'))),
        h('div', { className: 'ai-cert-main' },
          h('div', { className: 'ai-cert-state' }, p.statement || 'يشهد المعهد الأمريكي للدراسات التطبيقية للسياحة والبحوث الإدارية بأن السيد / السيدة'),
          h('div', { className: 'ai-cert-name' }, p.name || 'اسم الحاصل على الشهادة'),
          lines,
          cells ? h('div', { className: 'ai-cert-detrow' }, cells) : null),
        p.note ? h('div', { className: 'ai-cert-note' }, p.note) : h('div'),
        h('div', { className: 'ai-cert-foot' },
          h('div', { className: 'ai-cert-id' },
            h('div', { className: 'ai-cert-qr' }, h(QRCode, { value: verifyUrl, logoSrc: p.qrLogo === false ? undefined : p.logoSrc, square: true })),
            h('div', { className: 'ai-cert-idt' },
              h('span', { className: 'scan' }, 'امسح للتحقق من الوثيقة'),
              h('span', null, (p.idLabel || 'رقم الشهادة') + ': ', h('b', null, number)),
              h('span', null, 'تاريخ الإصدار: ', h('b', null, p.issued || '2026-10-14')))),
          signs.slice(0, 2).map(function (s, k) {
            return h('div', { key: k, className: 'ai-cert-sign' },
              k === 1 ? h('span', { className: 'ai-cert-stamp' }, 'مكان', h('br'), 'الختم') : null,
              h('div', { className: 'sigspace' }, h('em', null, 'التوقيع')), h('hr'), h('b', null, s[0]), h('span', null, s[1]));
          }))),
      stamp ? h('div', { className: 'ai-cert-void ai-cert-void-' + p.status }, h('span', null, stamp)) : null);
  }

  var SECTIONS = [
    { id: 'individuals', ar: 'الأفراد', icon: 'users' },
    { id: 'facilities', ar: 'المنشآت', icon: 'building-2' },
    { id: 'programs', ar: 'البرامج', icon: 'book-open' },
    { id: 'trainers', ar: 'المدربون', icon: 'presentation' },
    { id: 'approvals', ar: 'مستني اعتمادك', icon: 'stamp' },
    { id: 'certificates', ar: 'الشهادات', icon: 'award' },
    { id: 'badges', ar: 'البادجات', icon: 'badge-check' },
    { id: 'contracts', ar: 'التعاقدات', icon: 'handshake' },
    { id: 'quality', ar: 'الجودة', icon: 'shield-check' },
    { id: 'reports', ar: 'التقارير', icon: 'chart-column' },
    { id: 'magazine', ar: 'المجلة', icon: 'newspaper' },
    { id: 'content', ar: 'محتوى الموقع', icon: 'file-pen' },
    { id: 'inbox', ar: 'صندوق الوارد', icon: 'inbox' },
    { id: 'users', ar: 'المستخدمون والصلاحيات', icon: 'user-cog' }
  ];
  var SECTION_EN = { individuals: 'Individuals', facilities: 'Facilities', programs: 'Programmes', trainers: 'Trainers', certificates: 'Certificates', contracts: 'Contracts', quality: 'Quality', reports: 'Reports', users: 'Users & permissions', approvals: 'Awaiting your approval', badges: 'Badges', magazine: 'Magazine', content: 'Website content', inbox: 'Inbox' };
  function Sidebar(p) {
    var sections = p.sections || SECTIONS;
    var st = useState(p.active || 'certificates'), active = st[0], setActive = st[1];
    var user = p.user || (lang(p) === 'en' ? { name: 'Mona Hassan', role: 'Certificates Officer' } : { name: 'منى حسن', role: 'مسؤول الشهادات' });
    var en = lang(p) === 'en';
    return h('aside', { className: 'ai-side', dir: en ? 'ltr' : 'rtl' },
      h('div', { className: 'ai-side-brand' },
        p.logoSrc ? h('img', { src: p.logoSrc, alt: en ? 'AIAETAR badge' : 'شارة AIAETAR' }) : null,
        h('div', { className: 'ai-side-id' }, h('b', null, 'AIAETAR'),
          h('span', { className: 'ai-side-inst' }, en ? 'American Institute of Applied Education for Tourism & Administrative Research' : 'المعهد الأمريكي للدراسات التطبيقية للسياحة والبحوث الإدارية')),
        h('span', { className: 'ai-side-tag' }, en ? 'Central control panel' : 'لوحة التحكم المركزية')),
      h('nav', { 'aria-label': en ? 'Dashboard sections' : 'أقسام لوحة التحكم' },
        h('button', { type: 'button', className: 'ai-side-item', 'aria-current': active === 'home' ? 'page' : undefined, onClick: function () { setActive('home'); p.onSelect && p.onSelect('home'); } }, h(Icon, { name: 'layout-dashboard' }), en ? 'Home' : 'الرئيسية'),
        sections.map(function (s, i) {
          return h('button', { key: s.id, type: 'button', className: 'ai-side-item', 'aria-current': active === s.id ? 'page' : undefined,
            onClick: function () { setActive(s.id); p.onSelect && p.onSelect(s.id); } },
            h(Icon, { name: s.icon }), en ? (s.en || SECTION_EN[s.id] || s.ar) : s.ar, s.count != null ? h('span', { className: 'ai-num' }, String(s.count)) : null);
        })),
      h('div', { className: 'ai-side-user' }, h('span', { className: 'ai-avatar', 'aria-hidden': 'true' }, (user.name || '?').charAt(0)),
        h('div', null, user.name, h('small', null, user.role))));
  }

  function ConfirmDialog(p) {
    var tone = p.tone || 'danger';
    var st = useState(''), reason = st[0], setReason = st[1];
    var need = p.requireReason;
    return h('div', { className: cx('ai-dialog', tone === 'info' && 'ai-dialog-info'), role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'ai-dlg-t' },
      h('div', { className: 'ai-dialog-head' },
        h('div', { className: 'ai-dialog-icon' }, h(Icon, { name: tone === 'info' ? 'file-text' : 'ban' })),
        h('div', null, h('h3', { className: 'ai-dialog-title', id: 'ai-dlg-t' }, p.title), p.body ? h('p', { className: 'ai-dialog-body' }, p.body) : null)),
      need ? h('div', { className: 'ai-dialog-main' }, h('label', { className: 'ai-field-label', htmlFor: 'ai-dlg-r' }, need === true ? L(p, 'سبب الإجراء', 'Reason') : need),
        h('textarea', { id: 'ai-dlg-r', className: 'ai-textarea', value: reason, onChange: function (e) { setReason(e.target.value); }, placeholder: L(p, 'اكتب السبب، وسيُسجَّل في سجل الوثيقة', 'Write the reason. It is saved in the document history.') })) : null,
      h('div', { className: 'ai-dialog-foot' },
        h(Button, { variant: 'ghost', onClick: p.onCancel }, p.cancelLabel || L(p, 'رجوع', 'Back')),
        h(Button, { variant: tone === 'info' ? 'primary' : 'danger', disabled: need && !reason.trim(), onClick: function () { p.onConfirm && p.onConfirm(reason); } }, p.confirmLabel || L(p, 'تأكيد', 'Confirm'))));
  }

  var TL_ICON = { issue: 'award', revoke: 'ban', replace: 'refresh-cw', edit: 'file-text', approve: 'check', view: 'eye', export: 'download' };
  function RecordTimeline(p) {
    return h('ol', { className: 'ai-timeline' }, (p.events || []).map(function (e, i) {
      return h('li', { key: i, className: cx('ai-tl-item', 'ai-tl-' + (e.kind || 'edit')) },
        h('span', { className: 'ai-tl-dot' }, h(Icon, { name: TL_ICON[e.kind] || 'history' })),
        h('div', null,
          h('div', { className: 'ai-tl-head' }, h('b', null, e.action), h('time', null, e.at)),
          e.actor ? h('div', { className: 'ai-tl-actor' }, e.actor) : null,
          e.note ? h('p', { className: 'ai-tl-note' }, e.note) : null));
    }));
  }

  function NotificationList(p) {
    var items = p.items || [];
    var unread = items.filter(function (n) { return n.unread; }).length;
    return h('section', { className: 'ai-notes', 'aria-label': L(p, 'الإشعارات', 'Notifications') },
      h('div', { className: 'ai-notes-head' }, h('span', { className: 'ai-row' }, h(Icon, { name: 'bell' }), L(p, 'الإشعارات', 'Notifications')),
        unread ? h('span', { className: 'ai-badge ai-badge-pending' }, unread + L(p, ' جديدة', ' new')) : null,
        p.onMarkAll && unread ? h('button', { type: 'button', className: 'ai-link-btn', onClick: p.onMarkAll }, L(p, 'تعليم الكل كمقروء', 'Mark all read')) : null),
      items.map(function (n, i) {
        return h(p.onOpen ? 'button' : 'div', { key: i, type: p.onOpen ? 'button' : undefined, onClick: p.onOpen ? function () { p.onOpen(n, i); } : undefined, className: cx('ai-note', n.unread && 'ai-note-unread', p.onOpen && 'ai-note-btn') }, h('span', { className: 'ai-note-dot', 'aria-hidden': 'true' }),
          h('div', null, h('b', null, n.title), n.body ? h('p', null, n.body) : null, h('time', null, n.time)));
      }));
  }

  var api = { Button: Button, StatusBadge: StatusBadge, RoleBadge: RoleBadge, Field: Field, StatCard: StatCard, DataTable: DataTable, IssueStepper: IssueStepper,
    VerifyResult: VerifyResult, CertificateTemplate: CertificateTemplate, Sidebar: Sidebar, ConfirmDialog: ConfirmDialog, RecordTimeline: RecordTimeline,
    NotificationList: NotificationList, QRCode: QRCode, Select: Select, DatePicker: DatePicker, Icon: Icon, SECTIONS: SECTIONS, SECTION_EN: SECTION_EN, ROLES: ROLES, ISSUE_STEPS: ISSUE_STEPS, ISSUE_STEPS_EN: ISSUE_STEPS_EN, setLang: setLang, getLang: function () { return LANG; } };
  window.Aiaetar = Object.assign(window.Aiaetar || {}, api);
})();
