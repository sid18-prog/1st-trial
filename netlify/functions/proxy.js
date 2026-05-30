// Netlify Function proxy to forward requests to Google Apps Script and add CORS headers
// Deploy this in Netlify at netlify/functions/proxy

const TARGET = 'https://script.google.com/macros/s/AKfycbwRLMuKrVnP8pTJ5HXia8lWqCbm7BsyhGmrtqqDPMvv6djxN47fOGQM0tARBrSA1oit_w/exec';

exports.handler = async function(event) {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      },
      body: ''
    };
  }

  try {
    const fetchOptions = {
      method: event.httpMethod,
      headers: { 'Content-Type': event.headers['content-type'] || 'application/json' },
      body: event.body
    };

    const resp = await fetch(TARGET, fetchOptions);
    const text = await resp.text();

    // Mirror response and expose CORS to the browser
    return {
      statusCode: resp.status,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': resp.headers.get('content-type') || 'text/plain'
      },
      body: text
    };
  } catch (err) {
    return { statusCode: 502, headers: { 'Access-Control-Allow-Origin': '*' }, body: String(err) };
  }
};
