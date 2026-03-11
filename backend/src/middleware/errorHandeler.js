//Cental place ot handle all erros in the app 
//Insted of try/catch ererywhere , error bubble up here 
const errorHandler = (err, req, res, next) => {
    console.error('Error:', err.message);

    //Default error response 
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Something when wrong on the server.';

    res.status(statusCode).json({
        success: false,
        message,
    });
};

export default errorHandler;