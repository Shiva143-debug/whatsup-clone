import React, { useState, useRef, useEffect } from 'react';
import { Modal, Button, Alert } from 'react-bootstrap';
import Peer from 'simple-peer';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';

const VideoCall = ({ 
  show, 
  onHide, 
  contactUser, 
  isIncoming = false, 
  callType = 'video' // 'video' or 'audio'
}) => {
  const [stream, setStream] = useState(null);
  const [receivingCall, setReceivingCall] = useState(false);
  const [caller, setCaller] = useState('');
  const [callerSignal, setCallerSignal] = useState(null);
  const [callAccepted, setCallAccepted] = useState(false);
  const [callEnded, setCallEnded] = useState(false);
  const [callStarted, setCallStarted] = useState(false);
  const [error, setError] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('Initializing...');
  const [debugInfo, setDebugInfo] = useState([]);

  const myVideo = useRef();
  const userVideo = useRef();
  const connectionRef = useRef();
  
  const { socket } = useSocket();
  const { user } = useAuth();

  const addDebugInfo = (message) => {
    const timestamp = new Date().toLocaleTimeString();
    setDebugInfo(prev => [...prev, `${timestamp}: ${message}`]);
    console.log(`[VideoCall Debug] ${message}`);
  };

  useEffect(() => {
    if (show && !stream) {
      addDebugInfo(`Starting call setup - User: ${user?.username}, Contact: ${contactUser?.username}`);
      setConnectionStatus('Getting media access...');
      
      startCall().then(() => {
        addDebugInfo('Media stream obtained successfully');
        setConnectionStatus('Media ready, initiating call...');
        
        // Auto-start call if not incoming
        if (!isIncoming && contactUser) {
          setTimeout(() => {
            addDebugInfo(`Calling user ${contactUser.username} (ID: ${contactUser.id})`);
            callUser();
          }, 1000); // Give time for stream to be ready
        }
      }).catch(err => {
        addDebugInfo(`Failed to start call: ${err.message}`);
        setConnectionStatus('Failed to access media');
      });
    }

    return () => {
      if (stream) {
        addDebugInfo('Cleaning up media stream');
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [show]);

  useEffect(() => {
    if (!socket) return;

    const handleIncomingCall = (data) => {
      addDebugInfo(`Incoming call from: ${data.name} (${data.from})`);
      setConnectionStatus(`Incoming ${data.callType || 'video'} call from ${data.name}`);
      setReceivingCall(true);
      setCaller(data.from);
      setCallerSignal(data.signal);
    };

    const handleCallAccepted = (signal) => {
      addDebugInfo('Call accepted by remote user');
      setConnectionStatus('Call accepted, establishing connection...');
      setCallAccepted(true);
      if (connectionRef.current) {
        connectionRef.current.signal(signal);
      } else {
        addDebugInfo('ERROR: No connection reference available');
      }
    };

    const handleCallEnded = () => {
      addDebugInfo('Call ended by remote user');
      setConnectionStatus('Call ended by remote user');
      endCall();
    };

    socket.on('callUser', handleIncomingCall);
    socket.on('callAccepted', handleCallAccepted);
    socket.on('callEnded', handleCallEnded);

    return () => {
      socket.off('callUser', handleIncomingCall);
      socket.off('callAccepted', handleCallAccepted);
      socket.off('callEnded', handleCallEnded);
    };
  }, [socket]);

  const startCall = async () => {
    try {
      setError(null);
      const constraints = {
        video: callType === 'video',
        audio: true
      };

      console.log('Requesting media access:', constraints);
      const currentStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(currentStream);
      
      if (myVideo.current) {
        myVideo.current.srcObject = currentStream;
      }
      
      setCallStarted(true);
      console.log('Media stream started successfully');
      return currentStream;
    } catch (err) {
      console.error('Error accessing media devices:', err);
      setError('Could not access camera/microphone. Please check permissions.');
      throw err;
    }
  };

  const callUser = () => {
    if (!stream || !contactUser) {
      addDebugInfo('ERROR: Cannot start call - missing stream or contact');
      setConnectionStatus('Error: Missing requirements for call');
      return;
    }

    if (!socket) {
      addDebugInfo('ERROR: Socket not available');
      setConnectionStatus('Error: No socket connection');
      return;
    }

    addDebugInfo(`Starting call to: ${contactUser.username} (ID: ${contactUser.id})`);
    setConnectionStatus('Creating peer connection...');
    
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream: stream,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' }
        ]
      }
    });

    peer.on('signal', (data) => {
      addDebugInfo(`Sending call signal to user ${contactUser.id}`);
      setConnectionStatus('Sending call invitation...');
      socket.emit('callUser', {
        userToCall: contactUser.id,
        signalData: data,
        from: user.id,
        name: user.username,
        callType: callType
      });
    });

    peer.on('stream', (currentStream) => {
      console.log('Received remote stream');
      if (userVideo.current) {
        userVideo.current.srcObject = currentStream;
      }
    });

    peer.on('error', (err) => {
      console.error('Peer connection error:', err);
      setError('Call connection failed. Please try again.');
    });

    connectionRef.current = peer;
  };

  const answerCall = () => {
    if (!stream) {
      console.error('Cannot answer call: no stream available');
      return;
    }

    console.log('Answering call from:', caller);
    setCallAccepted(true);
    
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream: stream,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' }
        ]
      }
    });

    peer.on('signal', (data) => {
      console.log('Sending answer signal to:', caller);
      socket.emit('answerCall', { signal: data, to: caller });
    });

    peer.on('stream', (currentStream) => {
      console.log('Received caller stream');
      if (userVideo.current) {
        userVideo.current.srcObject = currentStream;
      }
    });

    peer.on('error', (err) => {
      console.error('Answer call error:', err);
      setError('Failed to establish call connection.');
    });

    peer.signal(callerSignal);
    connectionRef.current = peer;
  };

  const endCall = () => {
    setCallEnded(true);
    setCallAccepted(false);
    setCallStarted(false);
    
    if (connectionRef.current) {
      connectionRef.current.destroy();
    }
    
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    
    socket.emit('endCall', { to: contactUser?.id || caller });
    onHide();
  };

  const toggleMute = () => {
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
      }
    }
  };

  const toggleVideo = () => {
    if (stream && callType === 'video') {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
      }
    }
  };

  return (
    <Modal 
      show={show} 
      onHide={endCall} 
      size="lg" 
      centered
      backdrop="static"
      keyboard={false}
    >
      <Modal.Header>
        <Modal.Title>
          <i className={`fas fa-${callType} me-2 text-primary`}></i>
          {callType === 'video' ? 'Video Call' : 'Audio Call'}
          {contactUser && ` with ${contactUser.contact_name || contactUser.username}`}
        </Modal.Title>
      </Modal.Header>
      
      <Modal.Body className="p-0">
        {error && (
          <Alert variant="danger" className="m-3">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
          </Alert>
        )}

        {/* Connection Status */}
        <div className="connection-status bg-info text-white p-2 text-center">
          <small><i className="fas fa-info-circle me-1"></i>{connectionStatus}</small>
        </div>

        {/* Debug Information */}
        {debugInfo.length > 0 && (
          <div className="debug-info bg-dark text-light p-2" style={{ maxHeight: '100px', overflowY: 'auto', fontSize: '0.8rem' }}>
            <strong>Debug Log:</strong>
            {debugInfo.slice(-5).map((info, index) => (
              <div key={index}>{info}</div>
            ))}
          </div>
        )}

        <div className="call-container" style={{ minHeight: '400px', backgroundColor: '#000' }}>
          {/* Incoming call notification */}
          {receivingCall && !callAccepted && (
            <div className="incoming-call-overlay position-absolute w-100 h-100 d-flex flex-column justify-content-center align-items-center text-white">
              <div className="text-center">
                <i className={`fas fa-${callType} fa-3x mb-3 text-primary`}></i>
                <h4>Incoming {callType} call from {caller}</h4>
                <div className="mt-4">
                  <Button variant="success" size="lg" className="me-3" onClick={answerCall}>
                    <i className="fas fa-phone me-2"></i>
                    Answer
                  </Button>
                  <Button variant="danger" size="lg" onClick={endCall}>
                    <i className="fas fa-phone-slash me-2"></i>
                    Decline
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Video streams */}
          <div className="video-container position-relative w-100 h-100">
            {/* Remote video (full screen) */}
            {callAccepted && (
              <video
                ref={userVideo}
                autoPlay
                className="w-100 h-100"
                style={{ objectFit: 'cover' }}
              />
            )}

            {/* Local video (picture-in-picture) */}
            {callType === 'video' && stream && (
              <video
                ref={myVideo}
                autoPlay
                muted
                className="position-absolute"
                style={{
                  top: '10px',
                  right: '10px',
                  width: '150px',
                  height: '100px',
                  objectFit: 'cover',
                  borderRadius: '8px',
                  border: '2px solid white'
                }}
              />
            )}

            {/* Audio-only indicator */}
            {callType === 'audio' && callAccepted && (
              <div className="w-100 h-100 d-flex flex-column justify-content-center align-items-center text-white">
                <i className="fas fa-user-circle fa-5x mb-3"></i>
                <h4>{contactUser?.contact_name || contactUser?.username}</h4>
                <p>Audio call in progress...</p>
              </div>
            )}

            {/* Waiting for connection */}
            {!callAccepted && !receivingCall && callStarted && (
              <div className="w-100 h-100 d-flex flex-column justify-content-center align-items-center text-white">
                <div className="spinner-border text-primary mb-3" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <h4>Calling {contactUser?.contact_name || contactUser?.username}...</h4>
                <p>Waiting for them to answer</p>
              </div>
            )}
          </div>
        </div>
      </Modal.Body>
      
      <Modal.Footer className="bg-dark">
        <div className="d-flex justify-content-center w-100 gap-3">
          {/* Mute button */}
          <Button variant="secondary" onClick={toggleMute}>
            <i className="fas fa-microphone-slash"></i>
          </Button>
          
          {/* Video toggle (only for video calls) */}
          {callType === 'video' && (
            <Button variant="secondary" onClick={toggleVideo}>
              <i className="fas fa-video-slash"></i>
            </Button>
          )}
          
          {/* Call status indicator */}
          {!callAccepted && !receivingCall && callStarted && (
            <div className="text-white d-flex align-items-center">
              <div className="spinner-border spinner-border-sm me-2" role="status"></div>
              Calling...
            </div>
          )}
          
          {/* End call button */}
          <Button variant="danger" onClick={endCall}>
            <i className="fas fa-phone-slash me-2"></i>
            End Call
          </Button>
        </div>
      </Modal.Footer>
    </Modal>
  );
};

export default VideoCall;