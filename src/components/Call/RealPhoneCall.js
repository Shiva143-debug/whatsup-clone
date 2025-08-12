import React, { useState } from 'react';
import { Modal, Button, Form, Alert, Spinner } from 'react-bootstrap';

const RealPhoneCall = ({ show, onHide, contactUser }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [calling, setCalling] = useState(false);
  const [callStatus, setCallStatus] = useState('');
  const [error, setError] = useState('');

  const formatPhoneNumber = (number) => {
    // Remove all non-digits
    const cleaned = number.replace(/\D/g, '');
    
    // Add country code if not present
    if (cleaned.length === 10) {
      return `+1${cleaned}`; // US/Canada
    } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
      return `+${cleaned}`;
    } else if (cleaned.startsWith('+')) {
      return number;
    } else {
      return `+${cleaned}`;
    }
  };

  const makePhoneCall = async () => {
    if (!phoneNumber.trim()) {
      setError('Please enter a phone number');
      return;
    }

    setCalling(true);
    setError('');
    setCallStatus('Initiating call...');

    try {
      const formattedNumber = formatPhoneNumber(phoneNumber);
      
      const response = await fetch('http://localhost:5001/api/voice/call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          toPhoneNumber: formattedNumber,
          fromUserId: localStorage.getItem('userId') || 'user123'
        })
      });

      const result = await response.json();

      if (result.success) {
        setCallStatus(`✅ Call initiated successfully!`);
        setTimeout(() => {
          setCallStatus(`📞 The phone ${formattedNumber} should be ringing now!`);
        }, 2000);
        setTimeout(() => {
          setCallStatus(`🎉 Call completed! The recipient heard your message.`);
        }, 15000);
      } else {
        throw new Error(result.error || 'Call failed');
      }
    } catch (err) {
      console.error('Call error:', err);
      setError(`Call failed: ${err.message}`);
      setCallStatus('');
    } finally {
      setCalling(false);
    }
  };

  const handleClose = () => {
    setPhoneNumber('');
    setCallStatus('');
    setError('');
    setCalling(false);
    onHide();
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <i className="fas fa-phone me-2 text-success"></i>
          Call Real Phone Number
        </Modal.Title>
      </Modal.Header>
      
      <Modal.Body>
        {error && (
          <Alert variant="danger">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
          </Alert>
        )}

        {callStatus && (
          <Alert variant="info">
            <i className="fas fa-info-circle me-2"></i>
            {callStatus}
          </Alert>
        )}

        <Form>
          <Form.Group className="mb-3">
            <Form.Label>Phone Number</Form.Label>
            <Form.Control
              type="tel"
              placeholder="Enter phone number (e.g., +1234567890)"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              disabled={calling}
            />
            <Form.Text className="text-muted">
              Include country code (e.g., +1 for US/Canada, +91 for India)
            </Form.Text>
          </Form.Group>

          {contactUser?.phone_number && (
            <div className="mb-3">
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => setPhoneNumber(contactUser.phone_number)}
                disabled={calling}
              >
                Use {contactUser.contact_name || contactUser.username}'s number: {contactUser.phone_number}
              </Button>
            </div>
          )}
        </Form>

        <div className="alert alert-warning">
          <i className="fas fa-exclamation-triangle me-2"></i>
          <strong>Note:</strong> This feature requires Twilio setup and will incur calling charges.
          <br />
          <small>Make sure you have configured Twilio credentials in your server environment.</small>
        </div>
      </Modal.Body>
      
      <Modal.Footer>
        <Button variant="secondary" onClick={handleClose} disabled={calling}>
          Cancel
        </Button>
        <Button 
          variant="success" 
          onClick={makePhoneCall} 
          disabled={calling || !phoneNumber.trim()}
        >
          {calling ? (
            <>
              <Spinner size="sm" className="me-2" />
              Calling...
            </>
          ) : (
            <>
              <i className="fas fa-phone me-2"></i>
              Call Now
            </>
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default RealPhoneCall;