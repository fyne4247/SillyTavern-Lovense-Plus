// Minimal Buttplug v3 server: one Lovense Max with vibrate + constrict. Logs every device command as a JSON line.
import { WebSocketServer } from 'ws';
const port = Number(process.argv[2] || 12399);
const wss = new WebSocketServer({ port, host: '127.0.0.1' });
const MAX = { DeviceIndex: 0, DeviceName: 'Lovense Gemini', DeviceMessages: { ScalarCmd: [{ StepCount: 20, ActuatorType: 'Vibrate' }, { StepCount: 20, ActuatorType: 'Vibrate' }], StopDeviceCmd: {} } };
wss.on('connection', (ws) => {
    console.log(JSON.stringify({ event: 'client-connected' }));
    ws.on('message', (raw) => {
        for (const msg of JSON.parse(raw)) {
            const [type, body] = Object.entries(msg)[0];
            const reply = (t, extra = {}) => ws.send(JSON.stringify([{ [t]: { Id: body.Id, ...extra } }]));
            if (type === 'RequestServerInfo') reply('ServerInfo', { ServerName: 'fake', MessageVersion: 3, MaxPingTime: 0 });
            else if (type === 'RequestDeviceList') reply('DeviceList', { Devices: [MAX] });
            else if (type === 'SensorReadCmd') reply('Error', { ErrorMessage: 'no sensor', ErrorCode: 0 });
            else reply('Ok');
            if (['ScalarCmd', 'RotateCmd', 'LinearCmd', 'StopAllDevices', 'StopDeviceCmd'].includes(type)) {
                console.log(JSON.stringify({ t: Date.now(), type, body }));
            }
        }
    });
});
console.log(JSON.stringify({ event: 'listening', port }));
