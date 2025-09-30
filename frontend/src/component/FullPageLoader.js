// src/component/FullPageLoader.js
import React from 'react';
import { ClipLoader } from 'react-spinners';

const FullPageLoader = ({ message = "Processing..." }) => {
    return (
        <div style={{
            position: 'fixed',
            top: 0, left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
        }}>
            <ClipLoader color="#4A90E2" size={60} />
            <div style={{
                marginTop: '16px',
                fontSize: '18px',
                color: '#333',
                fontWeight: '500',
                textAlign: 'center'
            }}>
                {message}
            </div>
        </div>
    );
};

export default FullPageLoader;
