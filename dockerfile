FROM nginx:alpine

COPY dist/status-viewer-app/browser /usr/share/nginx/html

EXPOSE 80