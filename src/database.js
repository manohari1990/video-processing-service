import sql from 'mssql';

const config = {
    user: 'sa',
    password: 'LuckManu@1990',
    server: 'localhost',
    database: 'Local_VPS',
    port: 1433,
    options: {
        instanceName: 'MSSQL',
        encrypt: false,
        trustServerCertificate: true
    },
    pool:{                                  // potentially process multiple video messages over time
        max: 10,
        min: 0,
        idleTimeoutMillis: 3000
    }
}

const pool = new sql.ConnectionPool(config)

export const connectDB = async () => {
    try {
        await pool.connect();
        console.log('SQL Server connected successfully!');
        return pool;
    } catch (error) {
        console.error('SQL Server connection error:', error);
        throw error;
    }
};


export const saveRecord = async (videoInfo) => {
    console.log(videoInfo,"=================videoInfo")

    try{
        const pool = await connectDB();

        const result = await pool.request()
        .input('original_video_url', sql.VarChar(2048), `${videoInfo.original_video_url}`)
        .input('master_playlist_url', sql.VarChar(2048), `${videoInfo.master_playlist_url}`)
        .input('thumbnail_url', sql.VarChar(2048), `${videoInfo.thumbnail_url}`)
        .input('duration', sql.Decimal(10,2), `${videoInfo.duration}`)
        .input('resolution', sql.VarChar(10), videoInfo.resolution)
        .input('processing_status', sql.VarChar(20), 'READY')
        .query(`INSERT INTO video_processing(
                    original_video_url,
                    master_playlist_url,
                    thumbnail_url,
                    duration,
                    resolution,
                    processing_status
                )
                OUTPUT INSERTED.*
                VALUES (
                    @original_video_url,
                    @master_playlist_url,
                    @thumbnail_url,
                    @duration,
                    @resolution,
                    @processing_status
                ) `)

        // OUTPUT INSERTED.* - returns the newly inserted record along with primary key/ID
        console.log('Video record inserted:', result.recordset[0]);
        return result.recordset[0];
    }catch(error){
        console.error('Video insertion failed:', error);
        throw error;
    }
}

export {sql, pool}
