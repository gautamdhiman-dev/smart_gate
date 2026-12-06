import app from './app.js'
import env from './config/env.js'

const startServer = async () => {
    try{
        app.listen(env.PORT, () => {
            console.log('Server is running...')
        })
    }catch(e){
        console.log('Sever startup failed: ',e.message)
    }
}

startServer()